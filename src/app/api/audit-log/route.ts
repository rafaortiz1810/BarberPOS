import { verifyDemoSession } from "@/lib/demo-session";
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { cookies } from 'next/headers';

function isAdmin(cookieStore: Awaited<ReturnType<typeof cookies>>) {
  return verifyDemoSession(cookieStore);
}

// ✅ GET audit logs with pagination
export async function GET(request: Request) {
  try {
    const cookieStore = await cookies();
    if (!isAdmin(cookieStore)) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const limit = parseInt(searchParams.get('limit') || '100');
    const entity = searchParams.get('entity');

    const where: any = {};
    if (entity) where.entity = entity;

    const logs = await prisma.adminLog.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: limit,
    });

    const total = await prisma.adminLog.count({ where });

    return NextResponse.json({ logs, total });
  } catch (error) {
    console.error('[Audit Log GET]', error);
    return NextResponse.json({ error: 'Error al obtener logs' }, { status: 500 });
  }
}

// ✅ Helper para registrar cambios
export async function logAdminAction(
  adminUser: string,
  action: string,
  entity: string,
  entityId: number,
  beforeData?: any,
  afterData?: any
) {
  try {
    await prisma.adminLog.create({
      data: {
        adminUser,
        action,
        entity,
        entityId,
        beforeData: beforeData ? JSON.stringify(beforeData) : null,
        afterData: afterData ? JSON.stringify(afterData) : null,
      },
    });
  } catch (error) {
    console.error('[logAdminAction] Error:', error);
  }
}
