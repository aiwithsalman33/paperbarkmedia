import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';

const globalForDb = globalThis as unknown as { db?: PrismaClient };

function create() {
  return new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });
}

// Reuse one client across hot reloads in development.
export const db = globalForDb.db ?? create();
if (process.env.NODE_ENV !== 'production') globalForDb.db = db;
