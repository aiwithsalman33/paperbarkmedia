'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { deleteSubmission, resync, resyncAll, updateSubmission } from '@/lib/actions/inbox';
import type { SubmissionKind } from '@/lib/sheets';
import { Button } from '@/components/ui/button';
import { Label, Select, Textarea } from '@/components/ui/input';
import { Confirm } from './confirm';

type R = { ok: boolean; message: string };
const notify = (r: R) => {
  toast[r.ok ? 'success' : 'error'](r.message);
};

export function ResyncAll({ kind }: { kind: SubmissionKind }) {
  const [pending, start] = useTransition();
  return <Button variant="outline" disabled={pending} onClick={() => start(async () => notify(await resyncAll(kind)))}>{pending ? 'Syncing...' : 'Re-sync to Google Sheet'}</Button>;
}

export function InboxActions({ kind, id, inbox, notes, synced }: { kind: SubmissionKind; id: string; inbox: string; notes: string; synced: boolean }) {
  const [note, setNote] = useState(notes);
  const [pending, start] = useTransition();
  const router = useRouter();
  return (
    <div className="space-y-5">
      <div>
        <Label htmlFor="inbox-status">Status</Label>
        <Select id="inbox-status" value={inbox} onChange={(e) => start(async () => notify(await updateSubmission(kind, id, { inbox: e.target.value })))}>
          <option value="NEW">New</option><option value="READ">Read</option><option value="REPLIED">Replied</option>
        </Select>
      </div>
      <div>
        <Label htmlFor="inbox-notes">Private notes</Label>
        <Textarea id="inbox-notes" value={note} onChange={(e) => setNote(e.target.value)} />
        <Button size="sm" className="mt-2" disabled={pending} onClick={() => start(async () => notify(await updateSubmission(kind, id, { notes: note })))}>Save notes</Button>
      </div>
      <div className="flex flex-wrap gap-2">
        {!synced && <Button variant="outline" size="sm" disabled={pending} onClick={() => start(async () => notify(await resync(kind, id)))}>Re-sync to Google Sheet</Button>}
        <Confirm title="Delete this entry?" text="It is removed from this inbox. A copy already in Google Sheets stays there." action="Delete" onConfirm={async () => { notify(await deleteSubmission(kind, id)); router.push(`/admin/inbox/${kind}`); }}>
          <Button variant="danger" size="sm">Delete</Button>
        </Confirm>
      </div>
    </div>
  );
}
