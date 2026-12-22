import { verifyDemoSession } from "@/lib/demo-session";
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { cookies } from 'next/headers';
import * as XLSX from 'xlsx';

function isAdmin(cookieStore: Awaited<ReturnType<typeof cookies>>) {
  return verifyDemoSession(cookieStore);
}

export async function POST(request: Request) {
  try {
    const cookieStore = await cookies();
    if (!isAdmin(cookieStore)) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
    }

    const { type, period, from, to } = await request.json();

    const now = new Date();
    let fromDate: Date, toDate: Date = new Date(now);
    toDate.setHours(23, 59, 59, 999);

    switch (period) {
      case 'day':
        fromDate = new Date(now);
        fromDate.setHours(0, 0, 0, 0);
        break;
      case 'week':
        fromDate = new Date(now);
        const day = fromDate.getDay();
        fromDate.setDate(fromDate.getDate() - day);
        fromDate.setHours(0, 0, 0, 0);
        toDate = new Date(fromDate);
        toDate.setDate(fromDate.getDate() + 6);
        toDate.setHours(23, 0, 0, 0);
        break;
      case 'month':
        fromDate = new Date(now.getFullYear(), now.getMonth(), 1);
        toDate = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);
        break;
      case 'custom':
        fromDate = new Date(from || now.toISOString());
        if (to) toDate = new Date(to);
        break;
      default:
        fromDate = new Date(now);
        fromDate.setHours(0, 0, 0, 0);
    }

    if (type === 'sales') {
      const sales = await prisma.sale.findMany({
        where: { date: { gte: fromDate, lte: toDate } },
        include: { barber: true, product: true, service: true },
        orderBy: { date: 'desc' },
      });

      const historical = await prisma.historicalSale.findMany({
        where: { date: { gte: fromDate, lte: toDate } },
        orderBy: { date: 'desc' },
      });

      const data = [
        ...sales.map(s => ({
          Fecha: new Date(s.date).toLocaleString('es-CO'),
          Barbero: s.barber.name,
          Tipo: s.type,
          Servicio: s.service?.name || '',
          Producto: s.product?.name || '',
          Monto: s.amount,
          Propina: s.tip,
          Total: s.amount + s.tip,
          'Método de Pago': s.paymentMethod,
          Notas: s.notes || '',
        })),
        ...historical.map(s => ({
          Fecha: new Date(s.date).toLocaleDateString('es-CO'),
          Barbero: s.barberName,
          Tipo: s.type,
          Servicio: '',
          Producto: '',
          Monto: s.amount,
          Propina: s.tip,
          Total: s.amount + s.tip,
          'Método de Pago': s.paymentMethod === 'UNKNOWN' ? 'Sin dato' : s.paymentMethod,
          Notas: `Histórico Excel (${s.notes || ''})`,
        })),
      ];

      const workbook = XLSX.utils.book_new();
      const worksheet = XLSX.utils.json_to_sheet(data);
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Ventas');

      const buffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'buffer' });
      return new NextResponse(buffer, {
        status: 200,
        headers: {
          'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          'Content-Disposition': `attachment; filename="Ventas_${new Date().toISOString().split('T')[0]}.xlsx"`,
        },
      });
    } else if (type === 'expenses') {
      const expenses = await prisma.expense.findMany({
        where: {
          createdAt: { gte: fromDate, lte: toDate },
        },
        orderBy: { createdAt: 'desc' },
      });

      const data = expenses.map(e => ({
        Fecha: new Date(e.createdAt).toLocaleString('es-CO'),
        Mes: e.month,
        Año: e.year,
        Categoría: e.category,
        Concepto: e.label,
        Monto: e.amount,
      }));

      const workbook = XLSX.utils.book_new();
      const worksheet = XLSX.utils.json_to_sheet(data);
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Gastos');

      const buffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'buffer' });
      return new NextResponse(buffer, {
        status: 200,
        headers: {
          'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          'Content-Disposition': `attachment; filename="Gastos_${new Date().toISOString().split('T')[0]}.xlsx"`,
        },
      });
    }

    return NextResponse.json({ error: 'Tipo de exportación no válido' }, { status: 400 });
  } catch (error) {
    console.error('[Export Excel]', error);
    return NextResponse.json({ error: 'Error al exportar' }, { status: 500 });
  }
}
