import Link from 'next/link';
import { Card } from '@/components/ui/card';
import { requireUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { formatDateTime } from '@/lib/utils';

const PER_PAGE = 50;

export default async function AuditPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  await requireUser('ADMIN');
  const page = Math.max(1, Number((await searchParams).page) || 1);
  const [rows, total] = await Promise.all([db.auditLog.findMany({ orderBy: { createdAt: 'desc' }, skip: (page - 1) * PER_PAGE, take: PER_PAGE }), db.auditLog.count()]);
  const pages = Math.max(1, Math.ceil(total / PER_PAGE));
  return (
    <>
      <h1 className="mb-5 text-2xl font-bold">Audit log</h1>
      <Card>
        <ul className="divide-y divide-a-line">
          {rows.map((a) => (
            <li key={a.id} className="px-4 py-3 text-sm">
              <div className="flex flex-wrap justify-between gap-x-4"><span><b>{a.userName}</b>: {a.action} {a.label && <b>{a.label}</b>} in {a.entity}</span><time className="text-a-muted">{formatDateTime(a.createdAt)}</time></div>
              {a.changes && (
                <details className="mt-1">
                  <summary className="cursor-pointer text-a-muted">What changed</summary>
                  <dl className="mt-2 space-y-2">{Object.entries(a.changes as Record<string, { from: string; to: string }>).map(([k, v]) => <div key={k}><dt className="font-semibold">{k}</dt><dd className="break-words text-a-muted">{String(v.from)} <span aria-label="became">&rarr;</span> {String(v.to)}</dd></div>)}</dl>
                </details>
              )}
            </li>
          ))}
        </ul>
      </Card>
      {pages > 1 && <p className="mt-4 flex justify-end gap-3 text-sm">{page > 1 && <Link className="underline" href={`?page=${page - 1}`}>Previous</Link>} Page {page} of {pages} {page < pages && <Link className="underline" href={`?page=${page + 1}`}>Next</Link>}</p>}
    </>
  );
}
