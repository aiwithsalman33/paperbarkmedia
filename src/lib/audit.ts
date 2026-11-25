import 'server-only';
import { db } from './db';
import type { CurrentUser } from './auth';

/** Records who changed what. Long text is shortened; passwords never reach this function. */
export async function audit(user: CurrentUser | null, action: string, entity: string, entityId?: string | null, label?: string | null, before?: unknown, after?: unknown) {
  let changes: Record<string, { from: unknown; to: unknown }> | undefined;
  if (before && after) {
    changes = {};
    const short = (v: unknown) => {
      const s = typeof v === 'string' ? v : JSON.stringify(v ?? null);
      return s.length > 160 ? s.slice(0, 160) + '...' : s;
    };
    const a = before as Record<string, unknown>;
    const b = after as Record<string, unknown>;
    for (const k of Object.keys(b)) {
      if (['createdAt', 'updatedAt', 'id'].includes(k)) continue;
      const x = short(a[k]);
      const y = short(b[k]);
      if (x !== y) changes[k] = { from: x, to: y };
    }
    if (!Object.keys(changes).length) changes = undefined;
  }
  await db.auditLog.create({
    data: { userId: user?.id, userName: user?.name ?? 'System', action, entity, entityId: entityId ?? null, label: label?.slice(0, 200) ?? null, changes: changes as object | undefined },
  });
}
