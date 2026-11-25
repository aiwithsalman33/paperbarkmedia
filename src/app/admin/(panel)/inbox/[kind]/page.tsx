import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Download } from 'lucide-react';
import { ResyncAll } from '@/components/admin/inbox-actions';
import { Button } from '@/components/ui/button';
import { Badge, Card } from '@/components/ui/card';
import { Input, Select } from '@/components/ui/input';
import { requireUser } from '@/lib/auth';
import { submissionTable, type SubmissionKind } from '@/lib/sheets';
import { cn, formatDateTime } from '@/lib/utils';

const TABS: Record<string, { label: string; search: string[] }> = {
  contact: { label: 'Contact', search: ['name', 'email', 'phone', 'company', 'message', 'enquiryType'] },
  track: { label: 'Track submissions', search: ['name', 'email', 'phone', 'artistName', 'genre', 'language'] },
  newsletter: { label: 'Newsletter', search: ['email'] },
};
const PER_PAGE = 25;
type Entry = { id: string; inbox: string; sheetSynced: boolean; createdAt: Date; name?: string; email: string; artistName?: string; enquiryType?: string; message?: string; genre?: string; language?: string };

export default async function InboxPage({ params, searchParams }: { params: Promise<{ kind: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  await requireUser('ADMIN');
  const { kind } = await params;
  const tab = Object.hasOwn(TABS, kind) ? TABS[kind] : null;
  if (!tab) notFound();
  const sp = await searchParams;
  const q = (sp.q ?? '').trim().slice(0, 100);
  const page = Math.max(1, Number(sp.page) || 1);
  const inbox = ['NEW', 'READ', 'REPLIED'].includes(sp.inbox ?? '') ? sp.inbox : undefined;
  const where = { ...(inbox && { inbox }), ...(q && { OR: tab.search.map((s) => ({ [s]: { contains: q, mode: 'insensitive' } })) }) };
  const t = submissionTable(kind as SubmissionKind);
  const [rows, total]: [Entry[], number] = await Promise.all([t.findMany({ where, orderBy: { createdAt: 'desc' }, skip: (page - 1) * PER_PAGE, take: PER_PAGE }), t.count({ where })]);
  const pages = Math.max(1, Math.ceil(total / PER_PAGE));
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Inbox</h1>
        <div className="flex flex-wrap gap-2">
          <ResyncAll kind={kind as SubmissionKind} />
          <Button asChild variant="outline"><a href={`/api/admin/export/${kind}`}><Download /> Export CSV</a></Button>
        </div>
      </div>
      <nav aria-label="Inbox" className="mb-4 flex flex-wrap gap-1.5">
        {Object.entries(TABS).map(([k, d]) => <Link key={k} href={`/admin/inbox/${k}`} aria-current={k === kind ? 'page' : undefined} className={cn('rounded-full border border-a-line bg-white px-3.5 py-1.5 text-sm hover:border-a-ink', k === kind && 'border-a-ink bg-a-ink font-semibold text-white')}>{d.label}</Link>)}
      </nav>
      <form className="mb-4 flex flex-wrap gap-2">
        <Input name="q" defaultValue={q} placeholder="Search" aria-label="Search entries" className="max-w-64" />
        <Select name="inbox" defaultValue={inbox ?? ''} aria-label="Status" className="w-36"><option value="">Any status</option><option value="NEW">New</option><option value="READ">Read</option><option value="REPLIED">Replied</option></Select>
        <Button variant="outline">Filter</Button>
      </form>
      <Card>
        {!rows.length && <p className="p-6 text-a-muted">{q || inbox ? 'Nothing matches.' : 'No entries yet.'}</p>}
        <ul className="divide-y divide-a-line">
          {rows.map((r) => (
            <li key={r.id}>
              <Link href={`/admin/inbox/${kind}/${r.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 hover:bg-a-bg">
                <span className="min-w-0 flex-1 basis-48">
                  <span className={cn('block truncate', r.inbox === 'NEW' && 'font-bold')}>{kind === 'track' ? `${r.artistName} (${r.name})` : kind === 'contact' ? r.name : r.email}</span>
                  {kind !== 'newsletter' && <span className="block truncate text-sm text-a-muted">{kind === 'contact' ? `${r.enquiryType}: ${r.message}` : `${r.genre}, ${r.language}`}</span>}
                </span>
                <Badge tone={r.inbox === 'NEW' ? 'amber' : r.inbox === 'REPLIED' ? 'green' : 'grey'}>{r.inbox.charAt(0) + r.inbox.slice(1).toLowerCase()}</Badge>
                {!r.sheetSynced && <Badge tone="red">Not in Sheet</Badge>}
                <time className="text-sm text-a-muted">{formatDateTime(r.createdAt)}</time>
              </Link>
            </li>
          ))}
        </ul>
      </Card>
      {pages > 1 && <p className="mt-4 flex justify-end gap-3 text-sm">{page > 1 && <Link className="underline" href={`?${new URLSearchParams({ q, inbox: inbox ?? '', page: String(page - 1) })}`}>Previous</Link>} Page {page} of {pages} {page < pages && <Link className="underline" href={`?${new URLSearchParams({ q, inbox: inbox ?? '', page: String(page + 1) })}`}>Next</Link>}</p>}
    </>
  );
}
