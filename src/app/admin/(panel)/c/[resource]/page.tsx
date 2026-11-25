/* eslint-disable @next/next/no-img-element, @typescript-eslint/no-explicit-any */
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ImageIcon, Plus } from 'lucide-react';
import { StatusToggle } from '@/components/admin/status-toggle';
import { Button } from '@/components/ui/button';
import { Card, StatusBadge } from '@/components/ui/card';
import { Input, Select } from '@/components/ui/input';
import { requireUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { loadOptions } from '@/lib/admin-data';
import { resource, STATUS } from '@/lib/resources';
import { formatDate } from '@/lib/utils';

const PER_PAGE = 20;

export default async function ListPage({ params, searchParams }: { params: Promise<{ resource: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  await requireUser();
  const r = resource((await params).resource);
  if (!r) notFound();
  const sp = await searchParams;
  const q = (sp.q ?? '').trim().slice(0, 100);
  const page = Math.max(1, Number(sp.page) || 1);
  const status = sp.status === 'DRAFT' || sp.status === 'PUBLISHED' ? sp.status : undefined;
  const options = await loadOptions((r.filters ?? []).map((f) => f.source));

  const where: any = { ...(status && { status }) };
  if (q) where.OR = r.search.map((s) => ({ [s]: { contains: q, mode: 'insensitive' } }));
  for (const f of r.filters ?? []) {
    const v = sp[f.name];
    if (v && (f.options ?? options[f.source!]).some((o) => o.value === v)) where[f.name] = v;
  }
  const include: any = {};
  if (r.image) include[r.image] = true;
  for (const c of r.columns) if (c.name.includes('.')) include[c.name.split('.')[0]] = true;

  const t = (db as any)[r.model];
  const [items, total]: [any[], number] = await Promise.all([t.findMany({ where, orderBy: r.orderBy, skip: (page - 1) * PER_PAGE, take: PER_PAGE, ...(Object.keys(include).length && { include }) }), t.count({ where })]);
  const pages = Math.max(1, Math.ceil(total / PER_PAGE));
  const href = (p: number) => '?' + new URLSearchParams({ ...Object.fromEntries(Object.entries(sp).filter(([, v]) => typeof v === 'string' && v) as [string, string][]), page: String(p) });
  const cell = (item: any, c: (typeof r.columns)[number]) => {
    const v = c.name.split('.').reduce((o: any, k) => o?.[k], item);
    if (v === null || v === undefined || v === '') return '';
    if (c.kind === 'date') return formatDate(v, { day: 'numeric', month: 'short', year: 'numeric' });
    if (c.kind === 'enum') return String(v).charAt(0) + String(v).slice(1).toLowerCase();
    return String(v).slice(0, 90);
  };

  return (
    <>
      <div className="mb-1 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">{r.label}</h1>
        <Button asChild variant="accent"><Link href={`/admin/c/${r.key}/new`}><Plus /> New {r.singular}</Link></Button>
      </div>
      <p className="mb-5 text-a-muted">{r.intro}</p>
      <form className="mb-4 flex flex-wrap gap-2">
        <Input name="q" defaultValue={q} placeholder={`Search ${r.label.toLowerCase()}`} aria-label={`Search ${r.label.toLowerCase()}`} className="max-w-64" />
        <Select name="status" defaultValue={status ?? ''} aria-label="Status" className="w-36"><option value="">Any status</option>{STATUS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}</Select>
        {(r.filters ?? []).map((f) => <Select key={f.name} name={f.name} defaultValue={sp[f.name] ?? ''} aria-label={f.label} className="w-44"><option value="">{f.label}: all</option>{(f.options ?? options[f.source!]).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</Select>)}
        <Button variant="outline">Filter</Button>
      </form>
      <Card className="overflow-hidden">
        {!items.length && <p className="p-6 text-a-muted">{q || status ? 'Nothing matches. Try other filters.' : `No ${r.label.toLowerCase()} yet. Add the first one.`}</p>}
        <ul className="divide-y divide-a-line">
          {items.map((item) => (
            <li key={item.id} className="flex items-center gap-3 px-3 py-2.5 sm:gap-4 sm:px-4">
              {r.image && (item[r.image] ? <img src={item[r.image].url} alt="" loading="lazy" className="size-11 shrink-0 rounded-md bg-stone-800 object-cover" /> : <span className="grid size-11 shrink-0 place-items-center rounded-md bg-stone-200"><ImageIcon className="size-4 text-a-muted" /></span>)}
              <Link href={`/admin/c/${r.key}/${item.id}`} className="min-w-0 flex-1 rounded hover:underline">
                <span className="block truncate font-bold">{item[r.title]}</span>
                <span className="block truncate text-sm text-a-muted">{r.columns.map((c) => cell(item, c)).filter(Boolean).join(', ')}</span>
              </Link>
              <StatusBadge status={item.status} />
              {!item.system && <span className="hidden sm:block"><StatusToggle resourceKey={r.key} id={item.id} status={item.status} name={item[r.title]} /></span>}
            </li>
          ))}
        </ul>
      </Card>
      <div className="mt-4 flex items-center justify-between text-sm">
        <span className="text-a-muted">{total} in total</span>
        {pages > 1 && (
          <span className="flex items-center gap-3">
            {page > 1 && <Link className="underline" href={href(page - 1)}>Previous</Link>} Page {page} of {pages} {page < pages && <Link className="underline" href={href(page + 1)}>Next</Link>}
          </span>
        )}
      </div>
    </>
  );
}
