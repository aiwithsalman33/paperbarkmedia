import { createHmac } from 'node:crypto';
import { db } from './db';

/**
 * Visitor address. Nginx sets x-real-ip itself, so visitors cannot forge it.
 * It is hashed before storage, so no raw IP addresses are kept.
 */
export function clientKey(headers: Headers) {
  const ip = headers.get('x-real-ip') ?? 'local';
  return createHmac('sha256', process.env.AUTH_SECRET ?? '').update(ip).digest('hex').slice(0, 24);
}

/** Counts one attempt. Returns false when the limit for this window is exceeded. Survives restarts. */
export async function hit(key: string, limit: number, windowSeconds: number) {
  const rows = await db.$queryRaw<{ count: number }[]>`
    INSERT INTO "RateLimit" ("key", "count", "resetAt")
    VALUES (${key}, 1, (now() at time zone 'utc') + make_interval(secs => ${windowSeconds}::double precision))
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE WHEN "RateLimit"."resetAt" < (now() at time zone 'utc') THEN 1 ELSE "RateLimit"."count" + 1 END,
      "resetAt" = CASE WHEN "RateLimit"."resetAt" < (now() at time zone 'utc') THEN EXCLUDED."resetAt" ELSE "RateLimit"."resetAt" END
    RETURNING "count"`;
  return Number(rows[0].count) <= limit;
}

export const clearLimit = (key: string) => db.rateLimit.deleteMany({ where: { key } });
