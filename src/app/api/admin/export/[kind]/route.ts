import { NextResponse } from 'next/server';
import { getUser } from '@/lib/auth';
import { audit } from '@/lib/audit';
import { sheetColumns, submissionTable, type SubmissionKind } from '@/lib/sheets';
import { csvCell, formatDateTime } from '@/lib/utils';

export async function GET(_: Request, { params }: { params: Promise<{ kind: string }> }) {
  const user = await getUser();
  if (user?.role !== 'ADMIN') return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  const { kind } = await params;
  if (!['contact', 'track', 'newsletter'].includes(kind)) return NextResponse.json({ error: 'not found' }, { status: 404 });
  const k = kind as SubmissionKind;
  const cols = sheetColumns(k);
  const rows: Record<string, unknown>[] = await submissionTable(k).findMany({ orderBy: { createdAt: 'desc' } });
  const head = ['Received (IST)', ...cols.map((c) => c[1]), 'Status', 'Notes', 'In Google Sheet'];
  const lines = rows.map((r) => [formatDateTime(r.createdAt as Date), ...cols.map((c) => r[c[0]]), r.inbox, r.notes, r.sheetSynced ? 'Yes' : 'No']);
  await audit(user, 'export', 'Inbox', null, kind);
  // The BOM makes Excel read Tamil text correctly.
  return new NextResponse('﻿' + [head, ...lines].map((l) => l.map(csvCell).join(',')).join('\r\n'), {
    headers: { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': `attachment; filename="${kind}-${new Date().toISOString().slice(0, 10)}.csv"`, 'cache-control': 'no-store' },
  });
}
