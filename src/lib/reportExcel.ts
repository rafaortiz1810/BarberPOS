import * as XLSX from 'xlsx';
import { aggregate } from '@/lib/reports';

type Result = ReturnType<typeof aggregate>;

const PAY_LABELS: [string, string][] = [
  ['CASH', 'Efectivo'],
  ['CARD', 'Tarjeta'],
  ['TRANSFER', 'Transferencia'],
  ['UNKNOWN', 'Sin dato (histórico Excel)'],
];

const payCols = (pay: Record<string, number>) => Object.fromEntries(PAY_LABELS.map(([k, label]) => [label, pay[k] ?? 0]));

export function buildReportWorkbook(result: Result, barbers: string[]): Buffer {
  const wb = XLSX.utils.book_new();
  const t = result.totals;
  const byName = (n: string) => result.byBarber.find(x => x.name === n);

  const periodRows: Record<string, string | number>[] = result.series.map(r => ({
    Período: r.label, Clientes: r.clients, 'Venta servicios': r.services, 'Venta productos': r.products, 'Producción total': r.production, Propinas: r.tips,
    ...payCols(r.pay),
    ...Object.fromEntries(barbers.map(b => [`${b} (clientes)`, r.barbers[b]?.clients ?? 0])),
    ...Object.fromEntries(barbers.map(b => [`${b} (producción)`, (r.barbers[b]?.services ?? 0) + (r.barbers[b]?.products ?? 0)])),
  }));
  periodRows.push({
    Período: 'TOTAL', Clientes: t.clients, 'Venta servicios': t.services, 'Venta productos': t.products, 'Producción total': t.production, Propinas: t.tips,
    ...payCols(t.pay),
    ...Object.fromEntries(barbers.map(b => [`${b} (clientes)`, byName(b)?.clients ?? 0])),
    ...Object.fromEntries(barbers.map(b => [`${b} (producción)`, byName(b)?.production ?? 0])),
  });
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(periodRows), 'Por período');

  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(result.byBarber.map(b => ({
    Barbero: b.name, Clientes: b.clients, 'Venta servicios': b.services, 'Venta productos': b.products, 'Producción total': b.production, Propinas: b.tips,
    'Participación %': b.share, ...payCols(b.pay),
  }))), 'Por barbero');

  const totalPaid = Object.values(t.pay).reduce((a, b) => a + b, 0);
  const payRows: Record<string, string | number>[] = PAY_LABELS.map(([k, label]) => ({
    'Medio de pago': label, Monto: t.pay[k] ?? 0, '% del total': totalPaid ? +(((t.pay[k] ?? 0) / totalPaid) * 100).toFixed(1) : 0,
  }));
  payRows.push({ 'Medio de pago': 'TOTAL', Monto: totalPaid, '% del total': totalPaid ? 100 : 0 });
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(payRows), 'Medios de pago');

  return XLSX.write(wb, { bookType: 'xlsx', type: 'buffer' }) as Buffer;
}
