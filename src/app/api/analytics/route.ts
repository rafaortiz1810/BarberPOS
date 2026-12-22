import { verifyDemoSession } from "@/lib/demo-session";
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { cookies } from 'next/headers';
import Decimal from 'decimal.js';
import { parseLocalDate } from '@/lib/reports';

function isAdmin(cookieStore: Awaited<ReturnType<typeof cookies>>) {
  return verifyDemoSession(cookieStore);
}

/**
 * GET /api/analytics
 * Query params:
 *   period: 'day' | 'week' | 'month' | 'year' | 'custom'
 *   from: ISO date string (for custom)
 *   to:   ISO date string (for custom)
 *   breakdown: 'barber' | 'payment' | 'daily'
 *   source: 'live' | 'historical' | 'all' (default: 'all')
 */
export async function GET(request: Request) {
  try {
    const cookieStore = await cookies();
    if (!isAdmin(cookieStore)) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
    }
    const { searchParams } = new URL(request.url);
    const period = searchParams.get('period') || 'week';
    const breakdown = searchParams.get('breakdown') || 'barber';
    const source = searchParams.get('source') || 'all';

    const now = new Date();
    let from: Date;
    let to: Date = new Date(now);
    to.setHours(23, 59, 59, 999);

    switch (period) {
      case 'day':
        from = new Date(now);
        from.setHours(0, 0, 0, 0);
        break;
      case 'week': {
        // Week from Sunday 00:00 to Saturday 23:00
        from = new Date(now);
        const day = from.getDay(); // 0=Sunday
        from.setDate(from.getDate() - day);
        from.setHours(0, 0, 0, 0);
        to = new Date(from);
        to.setDate(from.getDate() + 6); // Saturday
        to.setHours(23, 0, 0, 0);
        break;
      }
      case 'month':
        from = new Date(now.getFullYear(), now.getMonth(), 1);
        to = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
        break;
      case 'year':
        from = new Date(now.getFullYear(), 0, 1);
        to = new Date(now.getFullYear(), 11, 31, 23, 59, 59, 999);
        break;
      case 'all':
        from = new Date('2020-01-01T00:00:00Z');
        to = new Date(now);
        to.setHours(23, 59, 59, 999);
        break;
      default:
        from = parseLocalDate(searchParams.get('from')) || new Date(now.getFullYear(), now.getMonth(), now.getDate());
        to = parseLocalDate(searchParams.get('to'), true) || to;
        break;
    }

    const dateFilter = { gte: from, lte: to };

    // ── Live sales ──────────────────────────────────────────────
    let liveSales: any[] = [];
    if (source !== 'historical') {
      liveSales = await prisma.sale.findMany({
        where: { date: dateFilter },
        include: { barber: true },
        orderBy: { date: 'asc' },
      });
    }

    // ── Historical sales ─────────────────────────────────────────
    let historicalSales: any[] = [];
    if (source !== 'live') {
      historicalSales = await prisma.historicalSale.findMany({
        where: { date: dateFilter },
        include: { barber: true },
        orderBy: { date: 'asc' },
      });
    }

    const allSales = [...liveSales, ...historicalSales];

    // ── Totals ───────────────────────────────────────────────────
    const totalAmount = allSales.reduce((s, sale) => s + sale.amount, 0);
    const totalTips   = allSales.reduce((s, sale) => s + (sale.tip || 0), 0);
    const count       = allSales.filter(s => s.type === 'SERVICE').reduce((s, sale) => s + (sale.clientsCount || 0), 0);
    
    // Calculate total commissions (salon accounting: 40% services + 15% products, excluding tips)
    let totalCommissions = 0;
    for (const sale of allSales) {
      if (sale.type === 'SERVICE') totalCommissions += sale.amount * 0.40;
      else totalCommissions += sale.amount * 0.15;
    }

    // ✅ Calculate prorated expenses with Decimal precision
    const allExpenses = await prisma.expense.findMany();
    let totalExpenses = new Decimal(0);
    for (const exp of allExpenses) {
      const expStart = new Date(exp.year, exp.month - 1, 1);
      const expEnd = new Date(exp.year, exp.month, 0, 23, 59, 59, 999);
      if (from <= expEnd && to >= expStart) {
        const overlapStart = new Date(Math.max(from.getTime(), expStart.getTime()));
        const overlapEnd = new Date(Math.min(to.getTime(), expEnd.getTime()));
        const overlapMs = new Decimal(overlapEnd.getTime() - overlapStart.getTime() + 1);
        const monthMs = new Decimal(expEnd.getTime() - expStart.getTime() + 1);
        const expAmount = new Decimal(exp.amount);
        const prorated = expAmount.mul(overlapMs.div(monthMs));
        totalExpenses = totalExpenses.plus(prorated);
      }
    }
    totalExpenses = new Decimal(totalExpenses.toFixed(2));

    const netIncome = new Decimal(totalAmount).minus(totalCommissions).minus(totalExpenses.toNumber());

    // Meses con ventas en el período que no tienen ningún gasto cargado (la utilidad neta quedaría sobreestimada)
    let monthsWithSales = 0;
    let monthsMissingExpenses = 0;
    if (allSales.length) {
      const times = allSales.map(s => new Date(s.date).getTime());
      const first = new Date(Math.min(...times));
      const last = new Date(Math.max(...times));
      const withExp = new Set(allExpenses.map(e => `${e.year}-${e.month}`));
      for (let y = first.getFullYear(), m = first.getMonth(); y < last.getFullYear() || (y === last.getFullYear() && m <= last.getMonth()); m++) {
        if (m > 11) { m = 0; y++; }
        monthsWithSales++;
        if (!withExp.has(`${y}-${m + 1}`)) monthsMissingExpenses++;
      }
    }

    // ── Payment breakdown ─────────────────────────────────────────
    const byPayment: Record<string, number> = { CASH: 0, CARD: 0, TRANSFER: 0 };
    for (const sale of allSales) {
      byPayment[sale.paymentMethod] = (byPayment[sale.paymentMethod] || 0) + sale.amount;
    }

    // ── Barber breakdown ──────────────────────────────────────────
    const byBarber: Record<string, { name: string; services: number; products: number; tips: number; total: number; clients: number }> = {};
    for (const sale of allSales) {
      const name = sale.barber?.name || sale.barberName || 'Desconocido';
      if (!byBarber[name]) byBarber[name] = { name, services: 0, products: 0, tips: 0, total: 0, clients: 0 };
      byBarber[name].total += sale.amount;
      byBarber[name].tips  += sale.tip || 0;
      if (sale.type === 'SERVICE') {
        byBarber[name].services += sale.amount;
        byBarber[name].clients += (sale.clientsCount || 0);
      } else {
        byBarber[name].products += sale.amount;
      }
    }

    // ── Temporal breakdown (daily or monthly) ─────────────────────
    const temporalMap: Record<string, number> = {};
    const groupMonthly = period === 'year' || period === 'custom';
    const groupYearly = period === 'all';
    
    for (const sale of allSales) {
      const d = new Date(sale.date);
      let key = d.toLocaleDateString('es-CO', { day: '2-digit', month: 'short' });
      if (groupYearly) {
        key = d.getFullYear().toString();
      } else if (groupMonthly) {
        key = d.toLocaleDateString('es-CO', { month: 'short', year: '2-digit' });
      }
      temporalMap[key] = (temporalMap[key] || 0) + sale.amount;
    }
    const daily = Object.entries(temporalMap).map(([date, total]) => ({ date, total }));

    return NextResponse.json({
      period, from: from.toISOString(), to: to.toISOString(),
      totalAmount, totalTips, count,
      totalCommissions, totalExpenses: totalExpenses.toNumber(), netIncome: netIncome.toNumber(),
      expenseCoverage: { monthsWithSales, monthsMissingExpenses },
      byPayment,
      byBarber: Object.values(byBarber),
      daily,
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Error en analytics' }, { status: 500 });
  }
}
