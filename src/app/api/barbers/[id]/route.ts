import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const body = await req.json();
    const { name, active } = body;
    const resolvedParams = await params;

    const id = parseInt(resolvedParams.id, 10);
    if (isNaN(id)) {
      return NextResponse.json({ error: 'ID inválido' }, { status: 400 });
    }

    const dataToUpdate: any = {};
    if (name !== undefined) dataToUpdate.name = name.trim();
    if (active !== undefined) dataToUpdate.active = active;

    const updatedBarber = await prisma.barber.update({
      where: { id },
      data: dataToUpdate,
    });

    return NextResponse.json(updatedBarber);
  } catch (error: any) {
    if (error.code === 'P2002') {
      return NextResponse.json({ error: 'El nombre ya está en uso' }, { status: 400 });
    }
    return NextResponse.json({ error: 'Error al actualizar barbero' }, { status: 500 });
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const resolvedParams = await params;
    const id = parseInt(resolvedParams.id, 10);
    if (isNaN(id)) {
      return NextResponse.json({ error: 'ID inválido' }, { status: 400 });
    }

    // Soft delete: just set active to false
    const deactivatedBarber = await prisma.barber.update({
      where: { id },
      data: { active: false },
    });

    return NextResponse.json(deactivatedBarber);
  } catch (error) {
    return NextResponse.json({ error: 'Error al desactivar barbero' }, { status: 500 });
  }
}
