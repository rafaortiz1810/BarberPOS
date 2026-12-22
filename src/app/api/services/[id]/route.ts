import { verifyDemoSession } from "@/lib/demo-session";
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { cookies } from 'next/headers';

function isAdmin(cookieStore: Awaited<ReturnType<typeof cookies>>) {
  return verifyDemoSession(cookieStore);
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const cookieStore = await cookies();
  if (!isAdmin(cookieStore)) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  }

  try {
    const { id: paramId } = await params;
    const id = parseInt(paramId);

    if (isNaN(id)) {
      return NextResponse.json({ error: 'ID inválido' }, { status: 400 });
    }

    const body = await request.json();
    const { name, default_price } = body;

    if (!name || !name.trim()) {
      return NextResponse.json({ error: 'El nombre del servicio es requerido' }, { status: 400 });
    }
    if (default_price == null || isNaN(parseFloat(default_price))) {
      return NextResponse.json({ error: 'El precio es requerido' }, { status: 400 });
    }

    const service = await prisma.service.update({
      where: { id },
      data: { name: name.trim(), default_price: parseFloat(default_price) },
    });

    return NextResponse.json(service);
  } catch (error) {
    console.error('[Services PUT]', error);
    return NextResponse.json({ error: 'Error al actualizar el servicio' }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const cookieStore = await cookies();
  if (!isAdmin(cookieStore)) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  }

  try {
    const { id: paramId } = await params;
    const id = parseInt(paramId);

    if (isNaN(id)) {
      return NextResponse.json({ error: 'ID inválido' }, { status: 400 });
    }

    await prisma.service.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('[Services DELETE]', error);
    return NextResponse.json({ error: 'Error al eliminar el servicio' }, { status: 500 });
  }
}
