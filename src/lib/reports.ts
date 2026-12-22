import { prisma } from '@/lib/prisma';

export type Group = 'day' | 'week' | 'month' | 'year';

export type NormSale = {
  date: Date;
  type: string;
  amount: number;
  tip: number;
  clients: number;
  barber: string;
  payment: string;
};

const pad = (n: number) => String(n).padStart(2, '0');
export const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

const MES_CORTO = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const MES_LARGO = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];

// 'YYYY-MM-DD' interpretado en hora local (no UTC), para no perder el último día del rango.
export function parseLocalDate(s: string | null | undefined, endOfDay = false): Date | null {
  const m = s ? /^(\d{4})-(\d{2})-(\d{2})/.exec(s) : null;
  if (!m) return null;
  const [y, mo, d] = [+m[1], +m[2], +m[3]];
  return endOfDay ? new Date(y, mo - 1, d, 23, 59, 59, 999) : new Date(y, mo - 1, d, 0, 0, 0, 0);
}

function weekStart(d: Date) {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  x.setDate(x.getDate() - x.getDay()); // semana domingo-sábado, igual que Comisiones
  return x;
}

export function bucketOf(d: Date, g: Group, from: Date, to: Date) {
  if (g === 'day') return { key: ymd(d), label: `${d.getDate()} ${MES_CORTO[d.getMonth()]} ${d.getFullYear()}` };
  if (g === 'week') {
    let s = weekStart(d);
    let e = new Date(s.getFullYear(), s.getMonth(), s.getDate() + 6);
    const key = ymd(s);
    if (s < from) s = new Date(from.getFullYear(), from.getMonth(), from.getDate());
    if (e > to) e = new Date(to.getFullYear(), to.getMonth(), to.getDate());
    return { key, label: `${s.getDate()} ${MES_CORTO[s.getMonth()]} – ${e.getDate()} ${MES_CORTO[e.getMonth()]} ${e.getFullYear()}` };
  }
  if (g === 'month') return { key: `${d.getFullYear()}-${pad(d.getMonth() + 1)}`, label: `${MES_LARGO[d.getMonth()]} ${d.getFullYear()}` };
  return { key: String(d.getFullYear()), label: String(d.getFullYear()) };
}

export async function loadSales(from: Date, to: Date, barber?: string | null): Promise<NormSale[]> {
  const dateWhere = { gte: from, lte: to };
  const [live, hist] = await Promise.all([
    prisma.sale.findMany({
      where: { date: dateWhere, ...(barber ? { barber: { name: barber } } : {}) },
      select: { date: true, type: true, amount: true, tip: true, clientsCount: true, paymentMethod: true, barber: { select: { name: true } } },
    }),
    prisma.historicalSale.findMany({
      where: { date: dateWhere, ...(barber ? { barberName: barber } : {}) },
      select: { date: true, type: true, amount: true, tip: true, clientsCount: true, paymentMethod: true, barberName: true },
    }),
  ]);
  return [
    ...live.map(s => ({ date: s.date, type: s.type, amount: s.amount, tip: s.tip || 0, clients: s.type === 'SERVICE' ? s.clientsCount || 0 : 0, barber: s.barber.name, payment: s.paymentMethod })),
    ...hist.map(s => ({ date: s.date, type: s.type, amount: s.amount, tip: s.tip || 0, clients: s.type === 'SERVICE' ? s.clientsCount || 0 : 0, barber: s.barberName, payment: s.paymentMethod })),
  ];
}

type Acc = { clients: number; services: number; products: number; tips: number; total: number; productSales: number; pay: Record<string, number> };
const emptyAcc = (): Acc => ({ clients: 0, services: 0, products: 0, tips: 0, total: 0, productSales: 0, pay: {} });
function add(a: Acc, s: NormSale) {
  a.total += s.amount;
  a.pay[s.payment] = (a.pay[s.payment] || 0) + s.amount;
  a.tips += s.tip;
  if (s.type === 'SERVICE') { a.services += s.amount; a.clients += s.clients; }
  else { a.products += s.amount; a.productSales += 1; }
}

export function aggregate(sales: NormSale[], g: Group, from: Date, to: Date) {
  const totals = emptyAcc();
  const byBarber: Record<string, Acc> = {};
  const byPayment: Record<string, number> = {};
  const series = new Map<string, { key: string; label: string; acc: Acc; barbers: Record<string, Acc> }>();
  const days = new Set<string>();

  for (const s of sales) {
    add(totals, s);
    days.add(ymd(s.date));
    (byBarber[s.barber] ||= emptyAcc());
    add(byBarber[s.barber], s);
    byPayment[s.payment] = (byPayment[s.payment] || 0) + s.amount;
    const b = bucketOf(s.date, g, from, to);
    let row = series.get(b.key);
    if (!row) { row = { key: b.key, label: b.label, acc: emptyAcc(), barbers: {} }; series.set(b.key, row); }
    add(row.acc, s);
    add((row.barbers[s.barber] ||= emptyAcc()), s);
  }

  const workedDays = days.size;
  return {
    totals: {
      ...totals,
      production: totals.services + totals.products,
      avgTicket: totals.clients ? Math.round(totals.services / totals.clients) : 0,
      workedDays,
      avgClientsPerDay: workedDays ? +(totals.clients / workedDays).toFixed(1) : 0,
      avgProductionPerDay: workedDays ? Math.round((totals.services + totals.products) / workedDays) : 0,
    },
    byBarber: Object.entries(byBarber)
      .map(([name, a]) => ({ name, ...a, production: a.services + a.products, share: totals.total ? +((a.total / totals.total) * 100).toFixed(1) : 0 }))
      .sort((a, b) => b.production - a.production),
    byPayment,
    series: [...series.values()]
      .sort((a, b) => (a.key < b.key ? -1 : 1))
      .map(r => ({ key: r.key, label: r.label, ...r.acc, production: r.acc.services + r.acc.products, barbers: r.barbers })),
  };
}

export async function dataCoverage() {
  const [h, l] = await Promise.all([
    prisma.historicalSale.aggregate({ _min: { date: true }, _max: { date: true } }),
    prisma.sale.aggregate({ _min: { date: true }, _max: { date: true } }),
  ]);
  const mins = [h._min.date, l._min.date].filter(Boolean) as Date[];
  const maxs = [h._max.date, l._max.date].filter(Boolean) as Date[];
  return {
    first: mins.length ? ymd(new Date(Math.min(...mins.map(d => d.getTime())))) : null,
    last: maxs.length ? ymd(new Date(Math.max(...maxs.map(d => d.getTime())))) : null,
  };
}
