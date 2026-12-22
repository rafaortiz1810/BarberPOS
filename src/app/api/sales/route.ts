import { verifyDemoSession } from "@/lib/demo-session";
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { cookies } from 'next/headers';
import Decimal from 'decimal.js';

function isAdmin(cookieStore: Awaited<ReturnType<typeof cookies>>) {
  return verifyDemoSession(cookieStore);
}

// ✅ Validar precisión de pagos con Decimal.js
function validateMixedPayment(cashAmount: number, otherAmount: number, totalAmount: number): { valid: boolean; error?: string } {
  const cash = new Decimal(cashAmount);
  const other = new Decimal(otherAmount);
  const total = new Decimal(totalAmount);

  if (!cash.plus(other).equals(total)) {
    return {
      valid: false,
      error: `Desglose no coincide: $${cash} + $${other} = $${cash.plus(other)}, pero total es $${total}`
    };
  }
  return { valid: true };
}

export async function GET(request: Request) {
  try {
    const cookieStore = await cookies();
    if (!isAdmin(cookieStore)) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
    }
    const { searchParams } = new URL(request.url);
    const from = searchParams.get('from');
    const to = searchParams.get('to');
    const barberId = searchParams.get('barberId');
    const paymentMethod = searchParams.get('paymentMethod');
    const limit = parseInt(searchParams.get('limit') || '50');

    const where: any = {};
    if (from || to) {
      where.date = {};
      if (from) where.date.gte = new Date(from);
      if (to)   where.date.lte = new Date(to);
    }
    if (barberId) where.barberId = parseInt(barberId);
    if (paymentMethod) where.paymentMethod = paymentMethod;

    const sales = await prisma.sale.findMany({
      where,
      include: { barber: true, product: true },
      orderBy: { date: 'desc' },
      take: limit,
    });

    return NextResponse.json(sales);
  } catch (error) {
    return NextResponse.json({ error: 'Error al obtener ventas' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { type, amount, barberId, productId, serviceId, paymentMethod = 'CARD', tip = 0, notes } = body;

    if (!type || amount === undefined || !barberId) {
      return NextResponse.json({ error: 'Faltan campos obligatorios' }, { status: 400 });
    }

    // Handle MIXED payment: split into 2 separate sale records
    if (paymentMethod === 'MIXED') {
      const { cashAmount = 0, otherAmount = 0, otherMethod = 'CARD' } = body;
      const totalAmount = parseFloat(amount);
      const parsedCash = parseFloat(cashAmount) || 0;
      const parsedOther = parseFloat(otherAmount) || 0;

      // ✅ Validación precisa con Decimal.js
      const validation = validateMixedPayment(parsedCash, parsedOther, totalAmount);
      if (!validation.valid) {
        return NextResponse.json({ error: validation.error }, { status: 400 });
      }

      if (type === 'PRODUCT') {
        if (!productId) return NextResponse.json({ error: 'Falta productId' }, { status: 400 });

        // ✅ Validación de stock con transacción segura
        const product = await prisma.product.findUnique({ where: { id: parseInt(productId) } });
        if (!product || product.stock <= 0) {
          return NextResponse.json({ error: 'Producto agotado o no encontrado' }, { status: 400 });
        }

        // Create two sale records + decrement stock in one transaction
        const operations: any[] = [];
        let firstSaleId: number | null = null;

        if (parsedCash > 0) {
          operations.push(prisma.sale.create({
            data: {
              type,
              amount: parsedCash,
              tip: parseFloat(tip) || 0,
              paymentMethod: 'CASH',
              barberId: parseInt(barberId),
              productId: parseInt(productId),
              notes: notes ? `${notes} (pago mixto - efectivo)` : 'Pago mixto - efectivo',
              clientsCount: 0,
              isMainSale: true,
            },
          }));
        }
        if (parsedOther > 0) {
          operations.push(prisma.sale.create({
            data: {
              type,
              amount: parsedOther,
              tip: parsedCash > 0 ? 0 : (parseFloat(tip) || 0),
              paymentMethod: otherMethod,
              barberId: parseInt(barberId),
              productId: parseInt(productId),
              notes: notes ? `${notes} (pago mixto - ${otherMethod === 'CARD' ? 'tarjeta' : 'transferencia'})` : `Pago mixto - ${otherMethod === 'CARD' ? 'tarjeta' : 'transferencia'}`,
              clientsCount: 0,
              isMainSale: false,
            },
          }));
        }

        operations.push(prisma.product.update({
          where: { id: parseInt(productId) },
          data: { stock: { decrement: 1 } },
        }));

        const results = await prisma.$transaction(operations);
        return NextResponse.json(results[0]);
      } else {
        // ✅ SERVICE type mixed payment con conteo correcto
        const operations: any[] = [];

        if (parsedCash > 0) {
          operations.push(prisma.sale.create({
            data: {
              type,
              amount: parsedCash,
              tip: parseFloat(tip) || 0,
              paymentMethod: 'CASH',
              barberId: parseInt(barberId),
              serviceId: serviceId ? parseInt(serviceId) : null,
              notes: notes ? `${notes} (pago mixto - efectivo)` : 'Pago mixto - efectivo',
              clientsCount: 1,
              isMainSale: true,
            },
          }));
        }
        if (parsedOther > 0) {
          operations.push(prisma.sale.create({
            data: {
              type,
              amount: parsedOther,
              tip: parsedCash > 0 ? 0 : (parseFloat(tip) || 0),
              paymentMethod: otherMethod,
              barberId: parseInt(barberId),
              serviceId: serviceId ? parseInt(serviceId) : null,
              notes: notes ? `${notes} (pago mixto - ${otherMethod === 'CARD' ? 'tarjeta' : 'transferencia'})` : `Pago mixto - ${otherMethod === 'CARD' ? 'tarjeta' : 'transferencia'}`,
              clientsCount: 0,
              isMainSale: false,
            },
          }));
        }

        const results = await prisma.$transaction(operations);
        return NextResponse.json(results[0]);
      }
    }

    // Regular (non-mixed) payment flow
    if (type === 'PRODUCT') {
      if (!productId) return NextResponse.json({ error: 'Falta productId' }, { status: 400 });

      const product = await prisma.product.findUnique({ where: { id: parseInt(productId) } });
      if (!product || product.stock <= 0) {
        return NextResponse.json({ error: 'Producto agotado o no encontrado' }, { status: 400 });
      }

      const [sale] = await prisma.$transaction([
        prisma.sale.create({
          data: {
            type,
            amount: parseFloat(amount),
            tip: parseFloat(tip) || 0,
            paymentMethod,
            barberId: parseInt(barberId),
            productId: parseInt(productId),
            notes,
            clientsCount: 0, // Product sales do NOT count as atenciones
          },
        }),
        prisma.product.update({
          where: { id: parseInt(productId) },
          data: { stock: { decrement: 1 } },
        }),
      ]);

      return NextResponse.json(sale);
    } else {
      const sale = await prisma.sale.create({
        data: {
          type,
          amount: parseFloat(amount),
          tip: parseFloat(tip) || 0,
          paymentMethod,
          barberId: parseInt(barberId),
          serviceId: serviceId ? parseInt(serviceId) : null,
          notes,
          clientsCount: 1, // Exactly 1 atención
        },
      });
      return NextResponse.json(sale);
    }
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Error al registrar la venta' }, { status: 500 });
  }
}
