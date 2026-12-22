import { verifyDemoSession } from "@/lib/demo-session";
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { cookies } from 'next/headers';

function isAdmin(cookieStore: Awaited<ReturnType<typeof cookies>>) {
  return verifyDemoSession(cookieStore);
}

function getWeekKey(date: Date) {
  const d = new Date(date);
  const day = d.getDay(); // 0 is Sunday
  d.setDate(d.getDate() - day);
  d.setHours(0, 0, 0, 0);
  return d.toISOString();
}

export async function GET(request: Request) {
  try {
    const cookieStore = await cookies();
    if (!isAdmin(cookieStore)) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
    }

    const liveSales = await prisma.sale.findMany({ select: { date: true, amount: true } });
    const historicalSales = await prisma.historicalSale.findMany({ select: { date: true, amount: true } });

    const allSales = [...liveSales, ...historicalSales];

    const weeks: Record<string, { start: Date; total: number }> = {};
    for (const sale of allSales) {
      const key = getWeekKey(sale.date);
      if (!weeks[key]) {
        weeks[key] = { start: new Date(key), total: 0 };
      }
      weeks[key].total += sale.amount;
    }

    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    let bestMonth = { start: null as Date | null, total: 0 };
    let bestYear = { start: null as Date | null, total: 0 };
    let bestAll = { start: null as Date | null, total: 0 };

    for (const key in weeks) {
      const w = weeks[key];
      
      if (w.total > bestAll.total) {
        bestAll = w;
      }
      
      if (w.start.getFullYear() === currentYear && w.total > bestYear.total) {
        bestYear = w;
      }
      
      if (w.start.getFullYear() === currentYear && w.start.getMonth() === currentMonth && w.total > bestMonth.total) {
        bestMonth = w;
      }
    }

    const formatWeek = (w: { start: Date | null, total: number }) => {
      if (!w.start || w.total === 0) return null;
      const end = new Date(w.start);
      end.setDate(end.getDate() + 6);
      return {
        label: `${w.start.toLocaleDateString('es-CO', { day: '2-digit', month: 'short' })} - ${end.toLocaleDateString('es-CO', { day: '2-digit', month: 'short', year: 'numeric' })}`,
        total: w.total
      };
    };

    return NextResponse.json({
      month: formatWeek(bestMonth),
      year: formatWeek(bestYear),
      all: formatWeek(bestAll)
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Error en best-weeks' }, { status: 500 });
  }
}
