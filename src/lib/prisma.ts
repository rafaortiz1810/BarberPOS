import { PrismaClient } from '@prisma/client';

const globalForPrisma = global as unknown as { prisma: PrismaClient };

// Always reuse the existing client to avoid exhausting DB connections.
// Hot-reload in dev creates new module instances — storing in global prevents
// multiple PrismaClient instances that cause queries to hang/timeout.
export const prisma =
  globalForPrisma.prisma ||
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
  });

globalForPrisma.prisma = prisma;
