import { db } from './db';

export type SubmissionKind = 'contact' | 'track' | 'newsletter';

// Column order in each tab. The Apps Script creates missing tabs and headers from this.
const TABS = {
  contact: {
    tab: 'Contact Leads',
    cols: [['name', 'Name'], ['email', 'Email'], ['phone', 'Phone'], ['company', 'Company'], ['enquiryType', 'Enquiry type'], ['message', 'Message'], ['consent', 'Consent']],
  },
  track: {
    tab: 'Artist Submissions',
    cols: [['name', 'Name'], ['email', 'Email'], ['phone', 'Phone'], ['artistName', 'Artist name'], ['genre', 'Genre'], ['language', 'Language'], ['trackLink', 'Track link'], ['message', 'Message'], ['consent', 'Consent']],
  },
  newsletter: { tab: 'Newsletter', cols: [['email', 'Email'], ['consent', 'Consent']] },
} satisfies Record<SubmissionKind, { tab: string; cols: [string, string][] }>;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const submissionTable = (kind: SubmissionKind): any =>
  ({ contact: db.contactSubmission, track: db.trackSubmission, newsletter: db.newsletterSubscriber })[kind];

/** The form's own fields, in Sheet order. */
export const sheetColumns = (kind: SubmissionKind) => TABS[kind].cols as [string, string][];

const STATUS: Record<string, string> = { NEW: 'New', READ: 'Read', REPLIED: 'Replied' };

/**
 * Sends one submission to Google Sheets: a new row the first time, an update to the same row after that.
 * Status and notes from the admin inbox travel with it. Records the outcome; never throws.
 */
export async function syncToSheet(kind: SubmissionKind, id: string, opts: { deleted?: boolean } = {}): Promise<{ ok: boolean; error?: string }> {
  const url = process.env.GOOGLE_SHEET_WEBHOOK_URL;
  if (!url) return { ok: false, error: 'GOOGLE_SHEET_WEBHOOK_URL is not set.' };
  const table = submissionTable(kind);
  try {
    const row = await table.findUnique({ where: { id } });
    if (!row) return { ok: false, error: 'Not found.' };
    const { tab, cols } = TABS[kind];
    const fmt = (v: unknown) => (typeof v === 'boolean' ? (v ? 'Yes' : 'No') : String(v ?? ''));
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        secret: process.env.GOOGLE_SHEET_SECRET ?? '',
        tab,
        id,
        createdAt: row.createdAt,
        headers: [...cols.map((c) => c[1]), 'Status', 'Notes'],
        values: [...cols.map((c) => fmt(row[c[0]])), opts.deleted ? 'Deleted from website' : (STATUS[row.inbox] ?? row.inbox), row.notes ?? ''],
      }),
      signal: AbortSignal.timeout(20_000),
    });
    const text = await res.text();
    let reply: { ok?: boolean; error?: string } = {};
    try {
      reply = JSON.parse(text);
    } catch {
      throw new Error(`Google replied ${res.status} with a page instead of data. Check that the Web App access is "Anyone".`);
    }
    if (!reply.ok) throw new Error(reply.error || 'The Sheet rejected the row.');
    if (!opts.deleted) await table.update({ where: { id }, data: { sheetSynced: true, syncError: null, syncTries: { increment: 1 } } });
    return { ok: true };
  } catch (e) {
    const error = (e instanceof Error ? e.message : String(e)).slice(0, 300);
    if (!opts.deleted) await table.update({ where: { id }, data: { syncError: error, syncTries: { increment: 1 } } }).catch(() => {});
    return { ok: false, error };
  }
}

/** Retries everything still waiting. Called every 10 minutes by instrumentation.ts. */
export async function retryPending() {
  if (!process.env.GOOGLE_SHEET_WEBHOOK_URL) return;
  for (const kind of ['contact', 'track', 'newsletter'] as const) {
    const rows = await submissionTable(kind).findMany({
      where: { sheetSynced: false, syncTries: { lt: 50 }, createdAt: { lt: new Date(Date.now() - 60_000) } },
      select: { id: true },
      orderBy: { createdAt: 'asc' },
      take: 20,
    });
    for (const r of rows) if (!(await syncToSheet(kind, r.id)).ok) break;
  }
}
