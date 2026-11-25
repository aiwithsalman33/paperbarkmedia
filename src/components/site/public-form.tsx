'use client';

import { useId, useState } from 'react';
import { toast, Toaster } from 'sonner';
import { contactSchema, fieldErrors, trackSchema } from '@/lib/submissions';
import { Turnstile } from './turnstile';

export type FormField = { name: string; label: string; type?: 'text' | 'email' | 'tel' | 'url' | 'textarea' | 'select'; options?: string[]; required?: boolean; help?: string; autoComplete?: string; wide?: boolean };
type Labels = { submit: string; sending: string; required: string; fix: string; error: string; limit: string; human: string; choose: string };

const KINDS = { contact: { url: '/api/contact', schema: contactSchema }, track: { url: '/api/submit-track', schema: trackSchema } };

export function PublicForm({ kind, fields, consent, success, siteKey, labels: l }: { kind: keyof typeof KINDS; fields: FormField[]; consent: string; success: string; siteKey: string; labels: Labels }) {
  const id = useId();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [state, setState] = useState<'idle' | 'busy' | 'done'>('idle');
  const [token, setToken] = useState('');
  const [tries, setTries] = useState(0);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const raw = Object.fromEntries(new FormData(form)) as Record<string, unknown>;
    const data = { ...raw, consent: raw.consent === 'on' };
    const focusFirst = (errs: Record<string, string>) => (form.elements.namedItem(Object.keys(errs)[0]) as HTMLElement | null)?.focus();

    const check = KINDS[kind].schema.safeParse(data);
    if (!check.success) {
      const errs = fieldErrors(check.error);
      setErrors(errs);
      toast.error(l.fix);
      return focusFirst(errs);
    }
    if (siteKey && !token) return void toast.error(l.human);
    setErrors({});
    setState('busy');
    try {
      const res = await fetch(KINDS[kind].url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...data, turnstile: token }) });
      if (res.ok) {
        toast.success(success);
        return setState('done');
      }
      const json = (await res.json()) as { error?: string; fields?: Record<string, string> };
      if (json.fields) {
        setErrors(json.fields);
        focusFirst(json.fields);
      }
      toast.error(json.fields ? l.fix : json.error === 'limit' ? l.limit : json.error === 'human' ? l.human : l.error);
    } catch {
      toast.error(l.error);
    }
    setToken('');
    setTries((n) => n + 1);
    setState('idle');
  }

  // One wrapper element: the toaster must not become a grid item of its own.
  return (
    <div>
      <Toaster theme="dark" position="bottom-center" richColors />
      {state === 'done' ? (
        <div role="status" className="border border-line bg-surface p-8 sm:p-12">
          <p className="display h-md">{success}</p>
        </div>
      ) : (
        <form noValidate onSubmit={submit} className="grid gap-5 sm:grid-cols-2">
          {fields.map((f) => {
            const fid = `${id}${f.name}`;
            const err = errors[f.name];
            const common = { id: fid, name: f.name, required: f.required, className: 'field', autoComplete: f.autoComplete, 'aria-invalid': err ? true : undefined, 'aria-describedby': [f.help && `${fid}h`, err && `${fid}e`].filter(Boolean).join(' ') || undefined } as const;
            return (
              <div key={f.name} className={f.wide || f.type === 'textarea' ? 'sm:col-span-2' : undefined}>
                <label htmlFor={fid} className="mb-2 block font-semibold">{f.label}{f.required && <span aria-hidden> *</span>}</label>
                {f.type === 'textarea' ? <textarea rows={6} {...common} /> : f.type === 'select' ? (
                  <select defaultValue="" {...common}><option value="">{l.choose}</option>{f.options!.map((o) => <option key={o}>{o}</option>)}</select>
                ) : <input type={f.type ?? 'text'} {...common} />}
                {f.help && <p id={`${fid}h`} className="mt-1.5 text-sm text-muted">{f.help}</p>}
                {err && <p id={`${fid}e`} className="mt-1.5 text-sm font-semibold text-[#ffb4a6]">{err}</p>}
              </div>
            );
          })}
          <input name="website" tabIndex={-1} autoComplete="off" aria-hidden className="absolute -left-[9999px]" />
          <div className="sm:col-span-2">
            <label className="flex gap-3"><input type="checkbox" name="consent" required aria-invalid={errors.consent ? true : undefined} aria-describedby={errors.consent ? `${id}c` : undefined} className="mt-1 size-5 shrink-0 accent-[var(--accent)]" /><span className="text-muted">{consent} <span aria-hidden>*</span></span></label>
            {errors.consent && <p id={`${id}c`} className="mt-1.5 text-sm font-semibold text-[#ffb4a6]">{errors.consent}</p>}
          </div>
          {siteKey && <div className="sm:col-span-2"><Turnstile siteKey={siteKey} onToken={setToken} resetKey={tries} /></div>}
          <div className="flex flex-wrap items-center gap-5 sm:col-span-2">
            <button className="btn btn-accent" disabled={state === 'busy'}>{state === 'busy' ? l.sending : l.submit}</button>
            <p className="text-sm text-muted">{l.required}</p>
          </div>
        </form>
      )}
    </div>
  );
}
