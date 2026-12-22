import { verifyDemoSession } from "@/lib/demo-session";
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { cookies } from 'next/headers';

function isAdmin(cookieStore: Awaited<ReturnType<typeof cookies>>) {
  return verifyDemoSession(cookieStore);
}

// ✅ GET reconciliations
export async function GET(request: Request) {
  try {
    const cookieStore = await cookies();
    if (!isAdmin(cookieStore)) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const limit = parseInt(searchParams.get('limit') || '30');
    const year = searchParams.get('year');
    const month = searchParams.get('month');

    const where: any = {};
    if (year && month) {
      const startDate = new Date(parseInt(year), parseInt(month) - 1, 1);
      const endDate = new Date(parseInt(year), parseInt(month), 0, 23, 59, 59);
      where.date = { gte: startDate, lte: endDate };
    }

    const reconciliations = await prisma.cashReconciliation.findMany({
      where,
      orderBy: { date: 'desc' },
      take: limit,
    });

    return NextResponse.json({ reconciliations });
  } catch (error) {
    console.error('[Cash Reconciliation GET]', error);
    return NextResponse.json({ error: 'Error al obtener reconciliaciones' }, { status: 500 });
  }
}

// ✅ POST new reconciliation
export async function POST(request: Request) {
  try {
    const cookieStore = await cookies();
    if (!isAdmin(cookieStore)) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
    }

    const { expectedCash, actualCash, notes, recordedBy } = await request.json();

    if (expectedCash === undefined || actualCash === undefined) {
      return NextResponse.json({ error: 'Montos requeridos' }, { status: 400 });
    }

    const expected = parseFloat(expectedCash);
    const actual = parseFloat(actualCash);
    const variance = actual - expected;

    const reconciliation = await prisma.cashReconciliation.create({
      data: {
        date: new Date(),
        expectedCash: expected,
        actualCash: actual,
        variance,
        notes: notes || null,
        recordedBy: recordedBy || 'admin',
      },
    });

    return NextResponse.json(reconciliation);
  } catch (error) {
    console.error('[Cash Reconciliation POST]', error);
    return NextResponse.json({ error: 'Error al crear reconciliación' }, { status: 500 });
  }
}
