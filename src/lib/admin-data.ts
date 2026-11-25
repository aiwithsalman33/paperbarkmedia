import 'server-only';
import { db } from './db';

/** Choices for relation fields. */
export async function loadOptions(sources: (string | undefined)[]) {
  const out: Record<string, { value: string; label: string }[]> = {};
  for (const s of new Set(sources)) {
    if (s === 'artists') out[s] = (await db.artist.findMany({ orderBy: { name: 'asc' }, select: { id: true, name: true } })).map((a) => ({ value: a.id, label: a.name }));
    if (s === 'releases') out[s] = (await db.release.findMany({ orderBy: { title: 'asc' }, select: { id: true, title: true } })).map((a) => ({ value: a.id, label: a.title }));
    if (s === 'video-categories') out[s] = (await db.videoCategory.findMany({ orderBy: { sortOrder: 'asc' }, select: { id: true, name: true } })).map((a) => ({ value: a.id, label: a.name }));
    if (s === 'platforms') out[s] = (await db.streamingPlatform.findMany({ orderBy: { sortOrder: 'asc' }, select: { key: true, name: true } })).map((a) => ({ value: a.key, label: a.name }));
  }
  return out;
}

export async function loadMedia(ids: unknown[]) {
  const rows = await db.media.findMany({ where: { id: { in: ids.filter((x): x is string => typeof x === 'string' && !!x) } } });
  return Object.fromEntries(rows.map((m) => [m.id, m]));
}
