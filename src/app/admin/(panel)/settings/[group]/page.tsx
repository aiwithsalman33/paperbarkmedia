import Link from 'next/link';
import { notFound } from 'next/navigation';
import { SettingsForm } from '@/components/admin/settings-form';
import { loadMedia } from '@/lib/admin-data';
import { requireUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { defaults, type Values } from '@/lib/fields';
import { SETTINGS } from '@/lib/settings';
import { cn } from '@/lib/utils';

export default async function SettingsPage({ params }: { params: Promise<{ group: string }> }) {
  await requireUser('ADMIN');
  const { group } = await params;
  const def = Object.hasOwn(SETTINGS, group) ? SETTINGS[group] : null;
  if (!def) notFound();
  const saved = ((await db.siteSetting.findUnique({ where: { key: group } }))?.value ?? {}) as Values;
  const initial = { ...defaults(def.fields), ...Object.fromEntries(Object.entries(saved).filter(([, v]) => v !== null)) };
  const media = JSON.parse(JSON.stringify(await loadMedia(def.fields.filter((f) => f.type === 'media').map((f) => initial[f.name]))));
  return (
    <>
      <h1 className="mb-4 text-2xl font-bold">Settings</h1>
      <nav aria-label="Settings" className="mb-6 flex flex-wrap gap-1.5">
        {Object.entries(SETTINGS).map(([k, d]) => <Link key={k} href={`/admin/settings/${k}`} aria-current={k === group ? 'page' : undefined} className={cn('rounded-full border border-a-line bg-white px-3.5 py-1.5 text-sm hover:border-a-ink', k === group && 'border-a-ink bg-a-ink font-semibold text-white')}>{d.label}</Link>)}
      </nav>
      <p className="mb-4 text-a-muted">{def.help}</p>
      <SettingsForm key={group} group={group} initial={initial} media={media} />
    </>
  );
}
