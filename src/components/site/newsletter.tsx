'use client';

import { useId, useState } from 'react';
import { Turnstile } from './turnstile';

type L = { email: string; button: string; success: string; error: string; limit: string; human: string; sending: string };

export function Newsletter({ siteKey, consent, labels: l }: { siteKey: string; consent: string; labels: L }) {
  const id = useId();
  const [state, setState] = useState<'idle' | 'busy' | 'done'>('idle');
  const [error, setError] = useState('');
  const [touched, setTouched] = useState(false);
  const [token, setToken] = useState('');
  const [tries, setTries] = useState(0);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setState('busy');
    setError('');
    try {
      const res = await fetch('/api/newsletter', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: f.get('email'), website: f.get('website'), consent: f.get('consent') === 'on', turnstile: token }) });
      if (res.ok) return setState('done');
      const { error: code } = await res.json();
      setError(code === 'limit' ? l.limit : code === 'human' ? l.human : l.error);
    } catch {
      setError(l.error);
    }
    setToken('');
    setTries((n) => n + 1);
    setState('idle');
  }

  if (state === 'done') return <p role="status" className="font-bold">{l.success}</p>;
  return (
    <form onSubmit={submit} onFocus={() => setTouched(true)} className="space-y-3">
      <label htmlFor={`${id}e`} className="sr-only">{l.email}</label>
      <input id={`${id}e`} name="email" type="email" required autoComplete="email" placeholder={l.email} className="field" />
      <input name="website" tabIndex={-1} autoComplete="off" aria-hidden className="absolute -left-[9999px]" />
      <label className="flex gap-3 text-sm text-muted"><input type="checkbox" name="consent" required className="mt-1 size-4 shrink-0 accent-[var(--accent)]" /> {consent}</label>
      {siteKey && touched && <Turnstile siteKey={siteKey} onToken={setToken} resetKey={tries} />}
      <button className="btn btn-line" disabled={state === 'busy'}>{state === 'busy' ? l.sending : l.button}</button>
      <p role="alert" className="text-sm text-[#ffb4a6]">{error}</p>
    </form>
  );
}
