'use client';

import { useActionState } from 'react';
import type { FormState } from '@/lib/actions/account';
import { Button } from '@/components/ui/button';
import { Input, Label, Select } from '@/components/ui/input';

type F = { name: string; label: string; type?: string; autoComplete?: string; options?: { value: string; label: string }[] };

/** Small form used for sign-in, password and invitation screens. */
export function AuthForm({ action, fields, submit, hidden, hideWhenDone }: { action: (s: FormState, f: FormData) => Promise<FormState>; fields: F[]; submit: string; hidden?: Record<string, string>; hideWhenDone?: boolean }) {
  const [state, run, pending] = useActionState(action, null);
  return (
    <form action={run} className="space-y-4">
      {Object.entries(hidden ?? {}).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      {!(hideWhenDone && state?.done) && (
        <>
          {fields.map((f) => (
            <div key={f.name}>
              <Label htmlFor={`a-${f.name}`}>{f.label}</Label>
              {f.options ? (
                <Select id={`a-${f.name}`} name={f.name}>{f.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</Select>
              ) : (
                <Input id={`a-${f.name}`} name={f.name} type={f.type ?? 'text'} autoComplete={f.autoComplete} required />
              )}
            </div>
          ))}
          <Button className="w-full" disabled={pending}>{pending ? 'Please wait...' : submit}</Button>
        </>
      )}
      <div aria-live="polite">
        {state?.error && <p className="rounded-lg bg-red-50 p-3 text-sm font-semibold text-red-800">{state.error}</p>}
        {state?.done && <p className="rounded-lg bg-green-50 p-3 text-sm font-semibold text-green-900">{state.done}</p>}
        {state?.link && <Input readOnly value={state.link} aria-label="Link" className="mt-2 font-mono text-xs" onFocus={(e) => e.target.select()} />}
      </div>
    </form>
  );
}
