'use client';

import { useEffect, useRef } from 'react';

type Api = { render: (el: HTMLElement, o: object) => string; remove: (id: string) => void; reset: (id: string) => void };
const api = () => (window as unknown as { turnstile?: Api }).turnstile;
let loading: Promise<void> | undefined;

function load() {
  return (loading ??= new Promise((done) => {
    const s = document.createElement('script');
    s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    s.async = true;
    s.onload = () => done();
    document.head.append(s);
  }));
}

/** Cloudflare security check. Change resetKey to get a fresh token after a failed send. */
export function Turnstile({ siteKey, onToken, resetKey }: { siteKey: string; onToken: (t: string) => void; resetKey: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const cb = useRef(onToken);
  useEffect(() => { cb.current = onToken; });
  useEffect(() => {
    let id: string | undefined;
    let gone = false;
    load().then(() => {
      if (!gone && ref.current) id = api()?.render(ref.current, { sitekey: siteKey, theme: 'dark', callback: (t: string) => cb.current(t), 'expired-callback': () => cb.current('') });
    });
    return () => { gone = true; if (id) api()?.remove(id); };
  }, [siteKey, resetKey]);
  return <div ref={ref} className="min-h-[65px]" />;
}
