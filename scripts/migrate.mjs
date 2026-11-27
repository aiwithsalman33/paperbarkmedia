// Applies prisma/migrations/*/migration.sql, keeping the same "_prisma_migrations" records as
// "prisma migrate deploy". This keeps the server image small: the Prisma CLI alone is about 250 MB.
// Each migration runs in one transaction, so a failure leaves the database as it was.
import { createHash, randomUUID } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'prisma', 'migrations');
if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is empty: check POSTGRES_USER, POSTGRES_PASSWORD and POSTGRES_DB in the settings.');
const client = new pg.Client({ connectionString: process.env.DATABASE_URL, connectionTimeoutMillis: 15_000 });
try {
  await client.connect();
} catch (e) {
  const why =
    e.code === '28P01'
      ? 'the database password is wrong. The database keeps the password it was first created with: put that one back in POSTGRES_PASSWORD, or, on a brand-new install with nothing to keep, delete the "pgdata" volume and deploy again.'
      : e.code === '3D000'
        ? 'the database named in POSTGRES_DB does not exist.'
        : e.code === 'ENOTFOUND' || e.code === 'EAI_AGAIN'
          ? 'the "db" container cannot be found. It must run in the same Docker setup as the app.'
          : e.code === 'ECONNREFUSED' || e.code === 'ETIMEDOUT'
            ? 'the database is not accepting connections. Check the "db" container log; a full disk is a common cause.'
            : e.message;
  console.error(`\n[migrate] Cannot reach the database: ${why}\n`);
  process.exit(1);
}
try {
  await client.query('SELECT pg_advisory_lock(72707369)'); // the lock Prisma uses, so two starts never overlap
  await client.query(`CREATE TABLE IF NOT EXISTS "_prisma_migrations" (
    "id" VARCHAR(36) PRIMARY KEY NOT NULL, "checksum" VARCHAR(64) NOT NULL, "finished_at" TIMESTAMPTZ,
    "migration_name" VARCHAR(255) NOT NULL, "logs" TEXT, "rolled_back_at" TIMESTAMPTZ,
    "started_at" TIMESTAMPTZ NOT NULL DEFAULT now(), "applied_steps_count" INTEGER NOT NULL DEFAULT 0)`);
  const done = new Set((await client.query('SELECT migration_name FROM "_prisma_migrations" WHERE finished_at IS NOT NULL AND rolled_back_at IS NULL')).rows.map((r) => r.migration_name));
  const names = readdirSync(dir, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort();
  let applied = 0;
  for (const name of names) {
    if (done.has(name)) continue;
    const sql = readFileSync(path.join(dir, name, 'migration.sql'), 'utf8');
    const checksum = createHash('sha256').update(sql).digest('hex');
    await client.query('BEGIN');
    try {
      await client.query(sql);
      await client.query('INSERT INTO "_prisma_migrations" (id, checksum, migration_name, started_at, finished_at, applied_steps_count) VALUES ($1, $2, $3, now(), now(), 1)', [randomUUID(), checksum, name]);
      await client.query('COMMIT');
      applied++;
      console.log(`Applied ${name}`);
    } catch (e) {
      await client.query('ROLLBACK');
      throw new Error(`Migration ${name} failed: ${e.message}`);
    }
  }
  console.log(applied ? `${applied} migration(s) applied.` : 'Database tables are up to date.');
} finally {
  await client.end();
}
