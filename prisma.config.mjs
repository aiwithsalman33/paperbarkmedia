// Prisma 7 reads connection settings from here. The app itself only needs DATABASE_URL.
import { defineConfig } from 'prisma/config';

try {
  process.loadEnvFile?.('.env');
} catch {
  /* no .env file: use real environment variables */
}

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations', seed: 'node prisma/seed.mjs' },
  // The placeholder lets "prisma generate" run at image build time, when no database exists.
  datasource: { url: process.env.DATABASE_URL ?? 'postgresql://build:build@localhost:5432/build' },
});
