import 'server-only';
import { after, type NextRequest, NextResponse } from 'next/server';
import type { z } from 'zod';
import { clientKey, hit } from './rate-limit';
import { fieldErrors } from './submissions';
import { syncToSheet, type SubmissionKind } from './sheets';
import { sendEmail, siteUrl } from './email';

async function humanCheck(token: unknown, ip: string | null) {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) return true; // Turnstile not set up: honeypot and rate limit still apply.
  if (typeof token !== 'string' || !token) return false;
  try {
    const body = new URLSearchParams({ secret, response: token });
    if (ip) body.set('remoteip', ip);
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body, signal: AbortSignal.timeout(8000) });
    return ((await res.json()) as { success?: boolean }).success === true;
  } catch {
    return false;
  }
}

/** Requests must come from our own pages. */
export function sameOrigin(req: NextRequest) {
  const origin = req.headers.get('origin');
  if (!origin) return false;
  try {
    const host = new URL(origin).host;
    return host === req.headers.get('host') || host === new URL(siteUrl()).host;
  } catch {
    return false;
  }
}

/** The whole path for a public form: checks, save to PostgreSQL, then Google Sheets and email in the background. */
export async function handleForm<S extends z.ZodType>(
  req: NextRequest,
  kind: SubmissionKind,
  schema: S,
  save: (data: z.infer<S>) => Promise<{ id: string; isNew?: boolean }>,
  alert: (data: z.infer<S>) => { subject: string; lines: string[] } | null,
) {
  if (!sameOrigin(req)) return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  if (Number(req.headers.get('content-length') ?? 0) > 50_000) return NextResponse.json({ error: 'too_large' }, { status: 413 });
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== 'object') return NextResponse.json({ error: 'invalid' }, { status: 400 });

  // Honeypot: people never see this field. Pretend success so bots learn nothing.
  if (body.website) return NextResponse.json({ ok: true });

  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: 'invalid', fields: fieldErrors(parsed.error) }, { status: 422 });
  if (!(await hit(`form:${kind}:${clientKey(req.headers)}`, 5, 3600))) return NextResponse.json({ error: 'limit' }, { status: 429 });
  if (!(await humanCheck(body.turnstile, req.headers.get('x-real-ip')))) return NextResponse.json({ error: 'human' }, { status: 400 });

  try {
    const row = await save(parsed.data as z.infer<S>);
    if (row.isNew !== false) {
      after(async () => {
        await syncToSheet(kind, row.id);
        const mail = alert(parsed.data as z.infer<S>);
        if (mail && process.env.ADMIN_EMAIL) await sendEmail(process.env.ADMIN_EMAIL, mail.subject, mail.lines, { label: 'Open in admin', url: `${siteUrl()}/admin/inbox/${kind}/${row.id}` });
      });
    }
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error(`Saving ${kind} failed`, e);
    return NextResponse.json({ error: 'server' }, { status: 500 });
  }
}
