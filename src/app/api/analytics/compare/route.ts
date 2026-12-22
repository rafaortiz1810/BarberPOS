import { verifyDemoSession } from "@/lib/demo-session";
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { cookies } from 'next/headers';

function isAdmin(cookieStore: Awaited<ReturnType<typeof cookies>>) {
  return verifyDemoSession(cookieStore);
}

function parseDate(str: string | null, endOfDay = false): Date | null {
  if (!str) return null;
  const [y, m, d] = str.split('-').map(Number);
  if (!y || !m || !d) return null;
  return endOfDay
    ? new Date(y, m - 1, d, 23, 59, 59, 999)
    : new Date(y, m - 1, d, 0, 0, 0, 0);
}

function buildLabel(from: Date, to: Date): string {
  const sameDay =
    from.getFullYear() === to.getFullYear() &&
    from.getMonth() === to.getMonth() &&
    from.getDate() === to.getDate();

  const opts: Intl.DateTimeFormatOptions = { day: '2-digit', month: 'short', year: 'numeric' };
  if (sameDay) return from.toLocaleDateString('es-CO', opts);
  return `${from.toLocaleDateString('es-CO', { day: '2-digit', month: 'short' })} – ${to.toLocaleDateString('es-CO', opts)}`;
}

async function fetchPeriodStats(from: Date, to: Date) {
  const dateFilter = { gte: from, lte: to };

  const [liveSales, historicalSales] = await Promise.all([
    prisma.sale.findMany({
      where: { date: dateFilter },
      include: { barber: true },
      orderBy: { date: 'asc' },
    }),
    prisma.historicalSale.findMany({
      where: { date: dateFilter },
      include: { barber: true },
      orderBy: { date: 'asc' },
    }),
  ]);

  const allSales = [...liveSales, ...historicalSales];

  const totalAmount      = allSales.reduce((s, x) => s + x.amount, 0);
  const totalTips        = allSales.reduce((s, x) => s + (x.tip || 0), 0);
  const clientsCount     = allSales.filter(x => x.type === 'SERVICE').reduce((s, x) => s + (x.clientsCount || 0), 0);
  const totalCommissions = allSales.reduce((s, x) => s + (x.type === 'SERVICE' ? x.amount * 0.40 : x.amount * 0.15), 0);
  const serviceRevenue   = allSales.filter(x => x.type === 'SERVICE').reduce((s, x) => s + x.amount, 0);
  const productRevenue   = allSales.filter(x => x.type === 'PRODUCT').reduce((s, x) => s + x.amount, 0);

  // Barber breakdown
  const byBarberMap: Record<string, { name: string; total: number; services: number; products: number; clients: number; tips: number }> = {};
  for (const sale of allSales) {
    const name = sale.barber?.name || (sale as any).barberName || 'Desconocido';
    if (!byBarberMap[name]) byBarberMap[name] = { name, total: 0, services: 0, products: 0, clients: 0, tips: 0 };
    byBarberMap[name].total += sale.amount;
    byBarberMap[name].tips  += sale.tip || 0;
    if (sale.type === 'SERVICE') {
      byBarberMap[name].services += sale.amount;
      byBarberMap[name].clients  += sale.clientsCount || 0;
    } else {
      byBarberMap[name].products += sale.amount;
    }
  }

  // Payment breakdown
  const byPayment: Record<string, number> = { CASH: 0, CARD: 0, TRANSFER: 0 };
  for (const sale of allSales) {
    byPayment[sale.paymentMethod] = (byPayment[sale.paymentMethod] || 0) + sale.amount;
  }

  // Daily map with exact day index (1..31) for multi-year month alignment
  const dailyByDayIndex: Record<number, number> = {};
  const temporalMap: Record<string, { label: string; ts: number; total: number }> = {};

  for (const sale of allSales) {
    const d = new Date(sale.date);
    const dayOfMonth = d.getDate();
    dailyByDayIndex[dayOfMonth] = (dailyByDayIndex[dayOfMonth] || 0) + sale.amount;

    const key = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
    const lbl = d.toLocaleDateString('es-CO', { day: '2-digit', month: 'short' });
    if (!temporalMap[key]) temporalMap[key] = { label: lbl, ts: d.getTime(), total: 0 };
    temporalMap[key].total += sale.amount;
  }

  const daily = Object.values(temporalMap)
    .sort((a, b) => a.ts - b.ts)
    .map(({ label, total }) => ({ date: label, total }));

  return {
    totalAmount, totalTips, clientsCount, totalCommissions,
    serviceRevenue, productRevenue,
    byBarber: Object.values(byBarberMap),
    byPayment,
    daily,
    dailyByDayIndex,
  };
}

/**
 * GET /api/analytics/compare
 * Query:
 * Mode 1: fromA, toA, fromB, toB (Custom Range)
 * Mode 2: monthCompare=true, month=1..12, years=2026,2025,2024...
 */
export async function GET(request: Request) {
  try {
    const cookieStore = await cookies();
    if (!isAdmin(cookieStore)) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const isMonthCompare = searchParams.get('monthCompare') === 'true';

    // ── MODO COMPARATIVA MENSUAL MULTIANUAL ────────────────────────
    if (isMonthCompare) {
      const month = parseInt(searchParams.get('month') || '10', 10); // 1-12
      const yearsParam = searchParams.get('years') || '2026,2025';
      const years = yearsParam.split(',').map(y => parseInt(y.trim(), 10)).filter(Boolean);

      const MONTH_NAMES = [
        'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
        'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
      ];
      const monthLabel = MONTH_NAMES[month - 1] || `Mes ${month}`;

      const yearResults = await Promise.all(
        years.map(async (yr) => {
          const from = new Date(yr, month - 1, 1, 0, 0, 0, 0);
          const to   = new Date(yr, month, 0, 23, 59, 59, 999);
          const stats = await fetchPeriodStats(from, to);
          return {
            year: yr,
            label: `${monthLabel} ${yr}`,
            from: from.toISOString(),
            to: to.toISOString(),
            daysInMonth: to.getDate(),
            ...stats,
          };
        })
      );

      // Calcular deltas respecto al año más reciente (índice 0)
      const base = yearResults[0];
      const comparisons = yearResults.slice(1).map(other => ({
        year: other.year,
        label: other.label,
        totalAmountDiff: base.totalAmount - other.totalAmount,
        totalAmountPct: other.totalAmount !== 0 ? ((base.totalAmount - other.totalAmount) / other.totalAmount) * 100 : null,
        clientsCountDiff: base.clientsCount - other.clientsCount,
        clientsCountPct: other.clientsCount !== 0 ? ((base.clientsCount - other.clientsCount) / other.clientsCount) * 100 : null,
      }));

      return NextResponse.json({
        type: 'MONTH_MULTIYEAR',
        month,
        monthLabel,
        years,
        results: yearResults,
        comparisons,
      });
    }

    // ── MODO COMPARATIVA PERSONALIZADA DE 2 RANGOS (CALENDARIO) ────
    const fromA = parseDate(searchParams.get('fromA'));
    const toA   = parseDate(searchParams.get('toA'), true);
    const fromB = parseDate(searchParams.get('fromB'));
    const toB   = parseDate(searchParams.get('toB'), true);

    if (!fromA || !toA || !fromB || !toB) {
      return NextResponse.json({ error: 'Faltan parámetros de fecha (fromA, toA, fromB, toB)' }, { status: 400 });
    }

    const [statsA, statsB] = await Promise.all([
      fetchPeriodStats(fromA, toA),
      fetchPeriodStats(fromB, toB),
    ]);

    const delta = (a: number, b: number) => ({
      absolute: a - b,
      percent: b !== 0 ? ((a - b) / b) * 100 : null,
    });

    return NextResponse.json({
      type: 'TWO_PERIODS',
      periodA: { label: buildLabel(fromA, toA), from: fromA.toISOString(), to: toA.toISOString(), ...statsA },
      periodB: { label: buildLabel(fromB, toB), from: fromB.toISOString(), to: toB.toISOString(), ...statsB },
      deltas: {
        totalAmount:      delta(statsA.totalAmount,      statsB.totalAmount),
        totalTips:        delta(statsA.totalTips,        statsB.totalTips),
        clientsCount:     delta(statsA.clientsCount,     statsB.clientsCount),
        totalCommissions: delta(statsA.totalCommissions, statsB.totalCommissions),
        serviceRevenue:   delta(statsA.serviceRevenue,   statsB.serviceRevenue),
        productRevenue:   delta(statsA.productRevenue,   statsB.productRevenue),
      },
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Error en comparativa' }, { status: 500 });
  }
}
