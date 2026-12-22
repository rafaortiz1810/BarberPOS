import { verifyDemoSession } from "@/lib/demo-session";
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { cookies } from 'next/headers';

function isAdmin(cookieStore: Awaited<ReturnType<typeof cookies>>) {
  return verifyDemoSession(cookieStore);
}

function isToday(date: Date): boolean {
  const now = new Date();
  return (
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate()
  );
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const cookieStore = await cookies();
  const isAdminUser = isAdmin(cookieStore);

  const { id } = await params;
  const saleId = parseInt(id);

  if (isNaN(saleId)) {
    return NextResponse.json({ error: 'ID inválido' }, { status: 400 });
  }

  const sale = await prisma.sale.findUnique({ where: { id: saleId } });
  if (!sale) {
    return NextResponse.json({ error: 'Venta no encontrada' }, { status: 404 });
  }

  if (!isToday(sale.date) && !isAdminUser) {
    return NextResponse.json(
      { error: 'Solo se pueden eliminar registros del día actual sin privilegios de administrador' },
      { status: 403 }
    );
  }

  // If it was a product sale, restore stock
  if (sale.type === 'PRODUCT' && sale.productId) {
    await prisma.$transaction([
      prisma.sale.delete({ where: { id: saleId } }),
      prisma.product.update({
        where: { id: sale.productId },
        data: { stock: { increment: 1 } },
      }),
    ]);
  } else {
    await prisma.sale.delete({ where: { id: saleId } });
  }

  return NextResponse.json({ success: true });
}

const VALID_PAYMENT_METHODS = ['CASH', 'CARD', 'TRANSFER'] as const;

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const cookieStore = await cookies();
    const isAdminUser = isAdmin(cookieStore);

    const { id } = await params;
    const saleId = parseInt(id, 10);

    if (isNaN(saleId)) {
      return NextResponse.json({ error: 'ID inválido' }, { status: 400 });
    }

    const sale = await prisma.sale.findUnique({ where: { id: saleId } });
    if (!sale) {
      return NextResponse.json({ error: 'Venta no encontrada' }, { status: 404 });
    }

    if (!isToday(sale.date) && !isAdminUser) {
      return NextResponse.json(
        { error: 'Solo se pueden editar registros del día actual sin privilegios de administrador' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { barberId, serviceId, amount, tip, paymentMethod } = body;

    const parsedBarberId = parseInt(String(barberId), 10);
    if (isNaN(parsedBarberId)) {
      return NextResponse.json({ error: 'Barbero inválido' }, { status: 400 });
    }

    const barber = await prisma.barber.findUnique({ where: { id: parsedBarberId } });
    if (!barber) {
      return NextResponse.json({ error: 'Barbero no encontrado' }, { status: 404 });
    }

    const parsedAmount = Number(amount);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      return NextResponse.json({ error: 'El monto debe ser mayor a 0' }, { status: 400 });
    }

    const parsedTip = tip === '' || tip === undefined || tip === null ? 0 : Number(tip);
    if (!Number.isFinite(parsedTip) || parsedTip < 0) {
      return NextResponse.json({ error: 'La propina no puede ser negativa' }, { status: 400 });
    }

    if (!VALID_PAYMENT_METHODS.includes(paymentMethod)) {
      return NextResponse.json({ error: 'Medio de pago inválido' }, { status: 400 });
    }

    let parsedServiceId: number | undefined;
    if (sale.type === 'SERVICE') {
      parsedServiceId = parseInt(String(serviceId), 10);
      if (isNaN(parsedServiceId)) {
        return NextResponse.json({ error: 'Debes seleccionar un servicio válido' }, { status: 400 });
      }
      const service = await prisma.service.findUnique({ where: { id: parsedServiceId } });
      if (!service) {
        return NextResponse.json({ error: 'Servicio no encontrado' }, { status: 404 });
      }
    }

    const updatedSale = await prisma.sale.update({
      where: { id: saleId },
      data: {
        barberId: parsedBarberId,
        ...(sale.type === 'SERVICE' ? { serviceId: parsedServiceId } : {}),
        amount: parsedAmount,
        tip: parsedTip,
        paymentMethod,
      },
      include: { barber: true, service: true, product: true },
    });

    return NextResponse.json(updatedSale);
  } catch (error) {
    console.error('[Sales PATCH]', error);
    return NextResponse.json({ error: 'Error al actualizar el registro' }, { status: 500 });
  }
}
