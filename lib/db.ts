// No 'server-only' import here: the deployment worker (plain Node via tsx) uses this module too,
// and 'server-only' only resolves inside a Next.js build.
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@/generated/prisma/client';

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };
const connectionString = process.env.DATABASE_URL ?? 'postgresql://postgres:postgres@localhost:5432/parkfolio?schema=public';
const adapter = new PrismaPg({ connectionString });
export const prisma = globalForPrisma.prisma ?? new PrismaClient({ adapter, log: process.env.NODE_ENV === 'development' ? ['error','warn'] : ['error'] });
if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;
