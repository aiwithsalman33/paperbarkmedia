'use server';

import { revalidatePath } from 'next/cache';
import { after } from 'next/server';
import { z } from 'zod';
import { assertUser } from '../auth';
import { audit } from '../audit';
import { submissionTable, syncToSheet, type SubmissionKind } from '../sheets';

const kinds = z.enum(['contact', 'track', 'newsletter']);

// Enquiries hold personal details, so only admins can open them.
export async function updateSubmission(kind: SubmissionKind, id: string, change: { inbox?: string; notes?: string }) {
  const me = await assertUser('ADMIN');
  const data = z.object({ inbox: z.enum(['NEW', 'READ', 'REPLIED']).optional(), notes: z.string().max(5000).optional() }).parse(change);
  const k = kinds.parse(kind);
  // Marked as waiting first, so the Sheet row is updated later even if Google is down right now.
  await submissionTable(k).update({ where: { id }, data: { ...data, sheetSynced: false, syncTries: 0 } });
  after(() => syncToSheet(k, id));
  await audit(me, data.inbox ? `mark ${data.inbox.toLowerCase()}` : 'note', 'Inbox', id, kind);
  revalidatePath('/admin/inbox', 'layout');
  return { ok: true, message: 'Saved.' };
}

export async function resync(kind: SubmissionKind, id: string) {
  const me = await assertUser('ADMIN');
  const r = await syncToSheet(kinds.parse(kind), id);
  await audit(me, 'sheet sync', 'Inbox', id, kind);
  revalidatePath('/admin/inbox', 'layout');
  return { ok: r.ok, message: r.ok ? 'Sent to Google Sheets.' : (r.error ?? 'Could not sync.') };
}

export async function resyncAll(kind: SubmissionKind) {
  const me = await assertUser('ADMIN');
  const k = kinds.parse(kind);
  const rows: { id: string }[] = await submissionTable(k).findMany({ where: { sheetSynced: false }, select: { id: true }, take: 50, orderBy: { createdAt: 'asc' } });
  let sent = 0;
  let error = '';
  for (const r of rows) {
    const res = await syncToSheet(k, r.id);
    if (!res.ok) {
      error = res.error ?? 'Could not sync.';
      break;
    }
    sent++;
  }
  await audit(me, 'sheet sync all', 'Inbox', null, kind);
  revalidatePath('/admin/inbox', 'layout');
  return { ok: !error, message: error ? `${sent} sent, then stopped: ${error}` : `${sent} sent to Google Sheets.` };
}

export async function deleteSubmission(kind: SubmissionKind, id: string) {
  const me = await assertUser('ADMIN');
  const k = kinds.parse(kind);
  // The Sheet keeps the row as a record, marked as deleted.
  const sheet = process.env.GOOGLE_SHEET_WEBHOOK_URL ? await syncToSheet(k, id, { deleted: true }) : { ok: true };
  await submissionTable(k).delete({ where: { id } });
  await audit(me, 'delete', 'Inbox', id, kind);
  revalidatePath('/admin/inbox', 'layout');
  return { ok: true, message: sheet.ok ? 'Deleted.' : `Deleted here. The Google Sheet row could not be marked: ${sheet.error}` };
}
