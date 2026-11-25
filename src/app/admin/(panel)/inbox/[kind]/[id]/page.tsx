import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { InboxActions } from '@/components/admin/inbox-actions';
import { Badge, Card } from '@/components/ui/card';
import { requireUser } from '@/lib/auth';
import { sheetColumns, submissionTable, type SubmissionKind } from '@/lib/sheets';
import { formatDateTime } from '@/lib/utils';

export default async function EntryPage({ params }: { params: Promise<{ kind: string; id: string }> }) {
  await requireUser('ADMIN');
  const { kind, id } = await params;
  if (!['contact', 'track', 'newsletter'].includes(kind)) notFound();
  const k = kind as SubmissionKind;
  const row = await submissionTable(k).findUnique({ where: { id } });
  if (!row) notFound();
  const show = (key: string) => {
    const v = row[key];
    if (key === 'email') return <a className="underline" href={`mailto:${v}`}>{v}</a>;
    if (key === 'phone') return <a className="underline" href={`tel:${String(v).replace(/[^+\d]/g, '')}`}>{v}</a>;
    if (key === 'trackLink' && /^https?:\/\//.test(v)) return <a className="break-all underline" href={v} target="_blank" rel="noopener noreferrer nofollow">{v}</a>;
    return typeof v === 'boolean' ? (v ? 'Yes' : 'No') : v || 'Not given';
  };
  return (
    <>
      <Link href={`/admin/inbox/${kind}`} className="mb-4 inline-flex items-center gap-2 text-sm underline underline-offset-4"><ArrowLeft className="size-4" /> Back to inbox</Link>
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <Card className="p-5">
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <h1 className="text-xl font-bold">{row.name ?? row.email}</h1>
            {row.sheetSynced ? <Badge tone="green">In Google Sheet</Badge> : <Badge tone="red">Not in Sheet</Badge>}
          </div>
          <dl className="space-y-3">
            {sheetColumns(k).map(([key, label]) => <div key={key}><dt className="text-sm text-a-muted">{label}</dt><dd className="whitespace-pre-wrap">{show(key)}</dd></div>)}
            <div><dt className="text-sm text-a-muted">Received</dt><dd>{formatDateTime(row.createdAt)}</dd></div>
            {row.syncError && !row.sheetSynced && <div><dt className="text-sm text-a-muted">Sheet problem</dt><dd className="text-red-800">{row.syncError}</dd></div>}
          </dl>
        </Card>
        <Card className="h-fit p-5"><InboxActions kind={k} id={id} inbox={row.inbox} notes={row.notes ?? ''} synced={row.sheetSynced} /></Card>
      </div>
    </>
  );
}
