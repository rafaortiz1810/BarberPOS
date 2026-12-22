import { verifyDemoSession } from "@/lib/demo-session";
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { cookies } from 'next/headers';

function isAdmin(cookieStore: Awaited<ReturnType<typeof cookies>>) {
  return verifyDemoSession(cookieStore);
}

export async function GET() {
  try {
    const services = await prisma.service.findMany({
      orderBy: { default_price: 'asc' },
    });
    return NextResponse.json(services);
  } catch (error) {
    console.error('[Services GET]', error);
    return NextResponse.json({ error: 'Error al obtener servicios' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const cookieStore = await cookies();
  if (!isAdmin(cookieStore)) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { name, default_price } = body;

    if (!name || !name.trim()) {
      return NextResponse.json({ error: 'El nombre del servicio es requerido' }, { status: 400 });
    }
    if (default_price == null || isNaN(parseFloat(default_price))) {
      return NextResponse.json({ error: 'El precio es requerido' }, { status: 400 });
    }

    const service = await prisma.service.create({
      data: {
        name: name.trim(),
        default_price: parseFloat(default_price),
      },
    });
    return NextResponse.json(service);
  } catch (error) {
    console.error('[Services POST]', error);
    return NextResponse.json({ error: 'Error al crear el servicio' }, { status: 500 });
  }
}
