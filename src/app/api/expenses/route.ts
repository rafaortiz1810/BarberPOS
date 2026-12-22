import { verifyDemoSession } from "@/lib/demo-session";
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { cookies } from 'next/headers';

function isAdmin(cookieStore: Awaited<ReturnType<typeof cookies>>) {
  return verifyDemoSession(cookieStore);
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const month = parseInt(searchParams.get('month') || String(new Date().getMonth() + 1));
    const year  = parseInt(searchParams.get('year')  || String(new Date().getFullYear()));

    const expenses = await prisma.expense.findMany({
      where: { month, year },
      orderBy: { createdAt: 'asc' },
    });

    const totalExpenses = expenses.reduce((s, e) => s + e.amount, 0);

    return NextResponse.json({ expenses, total: totalExpenses });
  } catch (error) {
    return NextResponse.json({ error: 'Error al obtener gastos' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const cookieStore = await cookies();
  if (!isAdmin(cookieStore)) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });

  try {
    const body = await request.json();
    const { month, year, category, label, amount } = body;

    if (!month || !year || !category || !label || amount === undefined) {
      return NextResponse.json({ error: 'Faltan campos' }, { status: 400 });
    }

    const expense = await prisma.expense.create({
      data: {
        month: parseInt(month),
        year:  parseInt(year),
        category,
        label,
        amount: parseFloat(amount),
      },
    });

    return NextResponse.json(expense);
  } catch (error) {
    return NextResponse.json({ error: 'Error al crear gasto' }, { status: 500 });
  }
}
