'use server';

import { updateTag } from 'next/cache';
import { Prisma } from '@prisma/client';
import { db } from '../db';
import { assertUser } from '../auth';
import { audit } from '../audit';
import { CONTENT_TAG } from '../data';
import { validate, type Field, type Values } from '../fields';
import { resource, type Resource } from '../resources';
import { SECTIONS } from '../home-sections';
import { SETTINGS } from '../settings';
import { cleanHtml } from '../sanitize';

export type SaveResult = { ok: true; id: string; slug?: string } | { ok: false; errors: Record<string, string>; message: string };

const RESERVED = ['admin', 'api', 'uploads', 'og', 'brand', 'search', 'maintenance', 'sitemap.xml', 'robots.txt', '_next'];
const fail = (errors: Record<string, string>, message = 'Please check the highlighted fields.'): SaveResult => ({ ok: false, errors, message });

// The generic editor works on many models, so the Prisma delegate is looked up by name.
/* eslint-disable @typescript-eslint/no-explicit-any */
const table = (r: Resource, tx: Prisma.TransactionClient | typeof db = db): any => (tx as any)[r.model];

function cleanRich(fields: Field[], data: Values) {
  for (const f of fields) if (f.type === 'richtext' && typeof data[f.name] === 'string') data[f.name] = cleanHtml(data[f.name] as string);
  return data;
}

export async function saveItem(key: string, id: string | null, input: unknown): Promise<SaveResult> {
  const user = await assertUser();
  const r = resource(key);
  if (!r) return fail({}, 'Unknown content type.');
  const { data, errors } = validate(r.fields, input);
  if (Object.keys(errors).length) return fail(errors);
  cleanRich(r.fields, data);

  const { artistIds, tracks, ...scalars } = data as Values & { artistIds?: string[]; tracks?: (Values & { id?: string })[] };
  const before = id ? await table(r).findUnique({ where: { id } }) : null;
  if (id && !before) return fail({}, 'This item no longer exists.');

  if (key === 'pages') {
    if (RESERVED.includes(String(scalars.slug))) return fail({ slug: 'This address is used by the system.' });
    if (before?.system) {
      scalars.slug = before.slug;
      scalars.status = 'PUBLISHED';
    }
  }

  try {
    const saved = await db.$transaction(async (tx) => {
      const row = id ? await table(r, tx).update({ where: { id }, data: scalars }) : await table(r, tx).create({ data: scalars });
      if (r.model === 'release') {
        await tx.releaseArtist.deleteMany({ where: { releaseId: row.id } });
        if (artistIds?.length) await tx.releaseArtist.createMany({ data: artistIds.map((artistId, i) => ({ releaseId: row.id, artistId, sortOrder: i })) });
        // Keep existing track rows (and their ids); only remove the ones taken out of the list.
        const keep = (tracks ?? []).map((t) => t.id).filter((x): x is string => !!x);
        await tx.track.deleteMany({ where: { releaseId: row.id, id: { notIn: keep } } });
        for (const [i, { id: tid, ...t }] of (tracks ?? []).entries()) {
          const values = { ...t, sortOrder: i } as Prisma.TrackUncheckedUpdateInput;
          if (tid) await tx.track.updateMany({ where: { id: tid, releaseId: row.id }, data: values });
          else await tx.track.create({ data: { ...(values as Prisma.TrackUncheckedCreateInput), releaseId: row.id } });
        }
      }
      if (r.model === 'video') {
        await tx.videoArtist.deleteMany({ where: { videoId: row.id } });
        if (artistIds?.length) await tx.videoArtist.createMany({ data: artistIds.map((artistId) => ({ videoId: row.id, artistId })) });
      }
      return row;
    });
    await audit(user, id ? 'update' : 'create', r.label, saved.id, saved[r.title], before, id ? saved : undefined);
    updateTag(CONTENT_TAG);
    return { ok: true, id: saved.id, slug: saved.slug };
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
      const field = r.fields.some((f) => f.name === 'slug') ? 'slug' : 'key';
      return fail({ [field]: 'Another item already uses this. Please change it.' });
    }
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2003') return fail({}, 'A linked item was deleted. Reload the page and choose again.');
    console.error('saveItem failed', e);
    return fail({}, 'Could not save. Please try again.');
  }
}

export async function deleteItem(key: string, id: string) {
  const user = await assertUser();
  const r = resource(key);
  if (!r) return { ok: false, message: 'Unknown content type.' };
  const row = await table(r).findUnique({ where: { id } });
  if (!row) return { ok: false, message: 'This item no longer exists.' };
  if (key === 'pages' && row.system) return { ok: false, message: 'System pages cannot be deleted.' };
  await table(r).delete({ where: { id } });
  await audit(user, 'delete', r.label, id, row[r.title]);
  updateTag(CONTENT_TAG);
  return { ok: true, message: 'Deleted.' };
}

export async function setStatus(key: string, id: string, status: 'DRAFT' | 'PUBLISHED') {
  const user = await assertUser();
  const r = resource(key);
  if (!r || !['DRAFT', 'PUBLISHED'].includes(status)) return { ok: false, message: 'Unknown content type.' };
  const before = await table(r).findUnique({ where: { id } });
  if (!before) return { ok: false, message: 'This item no longer exists.' };
  if (key === 'pages' && before.system) return { ok: false, message: 'System pages are always published.' };
  const row = await table(r).update({ where: { id }, data: { status } });
  await audit(user, status === 'PUBLISHED' ? 'publish' : 'unpublish', r.label, id, row[r.title]);
  updateTag(CONTENT_TAG);
  return { ok: true, message: status === 'PUBLISHED' ? 'Published.' : 'Moved to drafts.' };
}

// ---------- Homepage builder ----------

export async function saveSection(id: string, content: unknown): Promise<SaveResult> {
  const user = await assertUser();
  const s = await db.homepageSection.findUnique({ where: { id } });
  const def = s && SECTIONS[s.type];
  if (!s || !def) return fail({}, 'This section no longer exists.');
  const { data, errors } = validate(def.fields, content);
  if (Object.keys(errors).length) return fail(errors);
  cleanRich(def.fields, data);
  await db.homepageSection.update({ where: { id }, data: { content: data as Prisma.InputJsonValue } });
  await audit(user, 'update', 'Homepage', id, def.label, s.content, data);
  updateTag(CONTENT_TAG);
  return { ok: true, id };
}

export async function addSection(type: string) {
  const user = await assertUser();
  const def = SECTIONS[type];
  if (!def) return { ok: false, message: 'Unknown section.' };
  const last = await db.homepageSection.aggregate({ _max: { sortOrder: true } });
  const content = Object.fromEntries(def.fields.filter((f) => f.default !== undefined).map((f) => [f.name, f.default]));
  const s = await db.homepageSection.create({ data: { type, visible: false, sortOrder: (last._max.sortOrder ?? 0) + 1, content: content as Prisma.InputJsonValue } });
  await audit(user, 'create', 'Homepage', s.id, def.label);
  updateTag(CONTENT_TAG);
  return { ok: true, message: 'Section added. It stays hidden until you show it.' };
}

export async function toggleSection(id: string, visible: boolean) {
  const user = await assertUser();
  const s = await db.homepageSection.update({ where: { id }, data: { visible: !!visible } });
  await audit(user, visible ? 'show' : 'hide', 'Homepage', id, SECTIONS[s.type]?.label);
  updateTag(CONTENT_TAG);
  return { ok: true };
}

export async function deleteSection(id: string) {
  const user = await assertUser();
  const s = await db.homepageSection.delete({ where: { id } });
  await audit(user, 'delete', 'Homepage', id, SECTIONS[s.type]?.label);
  updateTag(CONTENT_TAG);
  return { ok: true };
}

export async function reorderSections(ids: string[]) {
  const user = await assertUser();
  if (!Array.isArray(ids) || ids.length > 100) return { ok: false };
  await db.$transaction(ids.map((id, i) => db.homepageSection.updateMany({ where: { id: String(id) }, data: { sortOrder: i } })));
  await audit(user, 'reorder', 'Homepage');
  updateTag(CONTENT_TAG);
  return { ok: true };
}

// ---------- Settings (admins only) ----------

export async function saveSettings(group: string, input: unknown): Promise<SaveResult> {
  const user = await assertUser('ADMIN');
  const def = SETTINGS[group];
  if (!def) return fail({}, 'Unknown settings.');
  const { data, errors } = validate(def.fields, input);
  if (Object.keys(errors).length) return fail(errors);
  const before = await db.siteSetting.findUnique({ where: { key: group } });
  const value = data as Prisma.InputJsonValue;
  await db.siteSetting.upsert({ where: { key: group }, create: { key: group, value }, update: { value } });
  await audit(user, 'update', 'Settings', group, def.label, before?.value ?? {}, data);
  updateTag(CONTENT_TAG);
  return { ok: true, id: group };
}
