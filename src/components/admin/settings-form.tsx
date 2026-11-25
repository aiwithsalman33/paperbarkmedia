'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import type { Values } from '@/lib/fields';
import { saveSettings } from '@/lib/actions/content';
import { SETTINGS } from '@/lib/settings';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { FieldInput } from './field-input';
import { useUnsaved } from './item-form';
import type { MediaItem } from './media';

export function SettingsForm({ group, initial, media }: { group: string; initial: Values; media: Record<string, MediaItem> }) {
  const def = SETTINGS[group];
  const router = useRouter();
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [dirty, setDirty] = useState(false);
  const [filter, setFilter] = useState('');
  const [pending, start] = useTransition();
  useUnsaved(dirty);
  const shown = def.fields.filter((f) => !filter || `${f.label} ${values[f.name] ?? ''}`.toLowerCase().includes(filter.toLowerCase()));

  return (
    <form
      noValidate
      className="max-w-3xl"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const res = await saveSettings(group, values);
          if (!res.ok) {
            setErrors(res.errors);
            return void toast.error(res.message);
          }
          setErrors({});
          setDirty(false);
          toast.success('Saved and live.');
          router.refresh();
        });
      }}
    >
      {group === 'labels' && <Input className="mb-4" placeholder="Find wording" aria-label="Find wording" value={filter} onChange={(e) => setFilter(e.target.value)} />}
      <Card className="space-y-5 p-5">
        {shown.map((f) => <FieldInput key={f.name} field={f} value={values[f.name]} onChange={(v) => { setDirty(true); setValues((o) => ({ ...o, [f.name]: v })); }} ctx={{ options: {}, media, errors }} all={values} />)}
      </Card>
      <div className="sticky bottom-0 mt-4 bg-a-bg/95 py-3"><Button variant="accent" disabled={pending}>{pending ? 'Saving...' : 'Save'}</Button></div>
    </form>
  );
}
