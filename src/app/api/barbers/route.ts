import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    const BARBER_ORDER = ['DemoA', 'DemoB', 'DemoC'];
    const allBarbers = await prisma.barber.findMany();
    const barbers = allBarbers.sort((a, b) => {
      const ai = BARBER_ORDER.indexOf(a.name);
      const bi = BARBER_ORDER.indexOf(b.name);
      return (ai === -1 ? 999 : ai) - (bi === -1 ? 999 : bi);
    });
    return NextResponse.json(barbers);
  } catch (error) {
    return NextResponse.json({ error: 'Error al obtener barberos' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { name } = body;

    if (!name || typeof name !== 'string') {
      return NextResponse.json({ error: 'El nombre es requerido' }, { status: 400 });
    }

    const exists = await prisma.barber.findUnique({
      where: { name: name.trim() },
    });

    if (exists) {
      return NextResponse.json({ error: 'Ya existe un barbero con este nombre' }, { status: 400 });
    }

    const newBarber = await prisma.barber.create({
      data: {
        name: name.trim(),
        active: true,
      },
    });

    return NextResponse.json(newBarber);
  } catch (error) {
    return NextResponse.json({ error: 'Error al crear barbero' }, { status: 500 });
  }
}
