const escape = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** Sends through Resend. Does nothing (and returns false) when RESEND_API_KEY is empty. */
export async function sendEmail(to: string, subject: string, lines: string[], link?: { label: string; url: string }) {
  const key = process.env.RESEND_API_KEY;
  if (!key) return false;
  const html =
    lines.map((l) => `<p>${escape(l).replace(/\n/g, '<br>')}</p>`).join('') + (link ? `<p><a href="${escape(link.url)}">${escape(link.label)}</a></p>` : '');
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
      body: JSON.stringify({ from: process.env.EMAIL_FROM, to, subject: subject.replace(/[\r\n]+/g, ' ').slice(0, 180), html }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) console.error('Email failed:', res.status, await res.text());
    return res.ok;
  } catch (e) {
    console.error('Email failed:', e);
    return false;
  }
}

export const siteUrl = () => (process.env.NEXTAUTH_URL || 'http://localhost:3000').replace(/\/$/, '');
