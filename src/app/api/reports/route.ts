import { verifyDemoSession } from "@/lib/demo-session";
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { prisma } from '@/lib/prisma';
import { aggregate, dataCoverage, loadSales, parseLocalDate, Group } from '@/lib/reports';
import { buildReportWorkbook } from '@/lib/reportExcel';

function isAdmin(cookieStore: Awaited<ReturnType<typeof cookies>>) {
  return verifyDemoSession(cookieStore);
}

const GROUPS: Group[] = ['day', 'week', 'month', 'year'];

/**
 * GET /api/reports?from=YYYY-MM-DD&to=YYYY-MM-DD&barber=<nombre|all>&group=day|week|month|year&format=json|xlsx
 */
export async function GET(request: Request) {
  try {
    const cookieStore = await cookies();
    if (!isAdmin(cookieStore)) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });

    const sp = new URL(request.url).searchParams;
    const coverage = await dataCoverage();
    const from = parseLocalDate(sp.get('from') || coverage.first);
    const to = parseLocalDate(sp.get('to') || coverage.last, true);
    if (!from || !to || from > to) return NextResponse.json({ error: 'Rango de fechas inválido' }, { status: 400 });

    const barberParam = sp.get('barber');
    const barber = barberParam && barberParam !== 'all' ? barberParam : null;
    const group = (GROUPS.includes(sp.get('group') as Group) ? sp.get('group') : 'month') as Group;

    const sales = await loadSales(from, to, barber);
    const result = aggregate(sales, group, from, to);

    // Período anterior de igual duración, para comparar. Si el rango llega al futuro (ej. "Este mes"),
    // se compara solo el tramo transcurrido para no comparar medio mes contra un mes completo.
    const now = new Date();
    const endToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
    const cmpTo = to < endToday ? to : endToday;
    const span = Math.max(cmpTo.getTime() - from.getTime(), 0);
    const prevTo = new Date(from.getTime() - 1);
    const prevFrom = new Date(prevTo.getTime() - span);
    const prevAgg = aggregate(await loadSales(prevFrom, prevTo, barber), group, prevFrom, prevTo).totals;

    const barbers = (await prisma.barber.findMany({ select: { name: true }, orderBy: { id: 'asc' } })).map(b => b.name);

    if (sp.get('format') === 'xlsx') {
      const buf = buildReportWorkbook(result, barbers);
      return new NextResponse(new Uint8Array(buf), {
        headers: {
          'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          'Content-Disposition': `attachment; filename="Reporte_${sp.get('from') || 'inicio'}_a_${sp.get('to') || 'hoy'}.xlsx"`,
        },
      });
    }

    return NextResponse.json({
      range: { from: sp.get('from') || coverage.first, to: sp.get('to') || coverage.last },
      group, barber, barbers, coverage,
      previous: { production: prevAgg.production, clients: prevAgg.clients },
      ...result,
    });
  } catch (error) {
    console.error('[reports]', error);
    return NextResponse.json({ error: 'Error al generar el reporte' }, { status: 500 });
  }
}
