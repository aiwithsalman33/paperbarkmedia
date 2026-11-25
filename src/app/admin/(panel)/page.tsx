import Link from 'next/link';
import { Album, Inbox, Users, Video } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { requireUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { formatDateTime } from '@/lib/utils';

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const user = await requireUser();
  const admin = user.role === 'ADMIN';
  const [releases, artists, videos, contact, tracks, unsynced, activity] = await Promise.all([
    db.release.count(), db.artist.count(), db.video.count(),
    db.contactSubmission.count({ where: { inbox: 'NEW' } }), db.trackSubmission.count({ where: { inbox: 'NEW' } }),
    Promise.all([db.contactSubmission.count({ where: { sheetSynced: false } }), db.trackSubmission.count({ where: { sheetSynced: false } })]).then(([x, y]) => x + y),
    db.auditLog.findMany({ orderBy: { createdAt: 'desc' }, take: 10 }),
  ]);
  const cards = [
    { label: 'Releases', value: releases, href: '/admin/c/releases', icon: Album },
    { label: 'Artists', value: artists, href: '/admin/c/artists', icon: Users },
    { label: 'Videos', value: videos, href: '/admin/c/videos', icon: Video },
    ...(admin ? [{ label: 'New enquiries', value: contact, href: '/admin/inbox/contact', icon: Inbox }, { label: 'New track submissions', value: tracks, href: '/admin/inbox/track', icon: Inbox }] : []),
  ];
  return (
    <>
      <h1 className="mb-6 text-2xl font-bold">Welcome, {user.name}</h1>
      {(await searchParams).denied && <p className="mb-6 rounded-lg bg-amber-100 p-3 text-sm font-semibold text-amber-900">That page is for admins only.</p>}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        {cards.map((c) => (
          <Link key={c.label} href={c.href} className="rounded-xl border border-a-line bg-white p-5 hover:border-a-ink">
            <c.icon className="mb-3 size-5 text-a-muted" />
            <p className="text-3xl font-bold tabular-nums">{c.value}</p>
            <p className="text-sm text-a-muted">{c.label}</p>
          </Link>
        ))}
      </div>
      {admin && unsynced > 0 && <p className="mt-4 text-sm text-a-muted">{unsynced} {unsynced === 1 ? 'entry is' : 'entries are'} waiting to reach Google Sheets. They are safe in the inbox and retried every 10 minutes.</p>}
      <h2 className="mt-10 mb-3 text-lg font-bold">Recent activity</h2>
      <Card>
        {!activity.length && <p className="p-4 text-a-muted">No changes yet.</p>}
        <ul className="divide-y divide-a-line">
          {activity.map((a) => (
            <li key={a.id} className="flex flex-wrap justify-between gap-x-4 px-4 py-3 text-sm">
              <span><b>{a.userName}</b>: {a.action} {a.label ? <b>{a.label}</b> : null} in {a.entity}</span>
              <time className="text-a-muted" dateTime={a.createdAt.toISOString()}>{formatDateTime(a.createdAt)}</time>
            </li>
          ))}
        </ul>
      </Card>
    </>
  );
}
