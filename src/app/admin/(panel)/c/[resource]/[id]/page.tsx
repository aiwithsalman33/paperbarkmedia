/* eslint-disable @typescript-eslint/no-explicit-any */
import { notFound } from 'next/navigation';
import { ItemForm } from '@/components/admin/item-form';
import { loadMedia, loadOptions } from '@/lib/admin-data';
import { requireUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { defaults, type Values } from '@/lib/fields';
import { resource } from '@/lib/resources';

export default async function EditPage({ params }: { params: Promise<{ resource: string; id: string }> }) {
  await requireUser();
  const { resource: key, id } = await params;
  const r = resource(key);
  if (!r) notFound();

  let initial: Values = defaults(r.fields);
  let locked = false;
  if (id === 'new') {
    for (const f of r.fields) if (f.type === 'date' && f.required) initial[f.name] = new Date().toISOString().slice(0, 10);
  } else {
    const include = r.model === 'release' ? { artists: { orderBy: { sortOrder: 'asc' } }, tracks: { orderBy: { sortOrder: 'asc' } } } : r.model === 'video' ? { artists: true } : undefined;
    const row = await (db as any)[r.model].findUnique({ where: { id }, include });
    if (!row) notFound();
    initial = Object.fromEntries(r.fields.map((f) => [f.name, f.name === 'artistIds' ? row.artists.map((a: any) => a.artistId) : row[f.name]]));
    locked = !!row.system;
  }
  const options = await loadOptions([...r.fields.map((f) => f.source), ...(r.fields.some((f) => f.type === 'platformLinks') ? ['platforms'] : [])]);
  const media = await loadMedia(r.fields.filter((f) => f.type === 'media').map((f) => initial[f.name]));
  // Plain JSON only: dates become text before they reach the browser form.
  const plain = JSON.parse(JSON.stringify({ initial, media }));
  return <ItemForm key={id} resourceKey={r.key} id={id === 'new' ? null : id} initial={plain.initial} options={options} media={plain.media} locked={locked} />;
}
