import { PrismaClient } from '@prisma/client';

/**
 * Singleton do Prisma Client.
 * Evita o "too many connections" em hot reload do Next dev.
 * Em produção (serverless), cada lambda gera sua própria instância;
 * o pooler do Supabase (DATABASE_URL com ?pgbouncer=true) absorve a carga.
 */

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const db =
  globalForPrisma.prisma ??
  new PrismaClient({
    log:
      process.env.NODE_ENV === 'development'
        ? ['warn', 'error']
        : ['error'],
  });

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = db;
}
