'use client';

import { useEffect, useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Eye, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import type { Values } from '@/lib/fields';
import { deleteItem, saveItem } from '@/lib/actions/content';
import { resource } from '@/lib/resources';
import { slugify } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Confirm } from './confirm';
import { FieldInput, type Options } from './field-input';
import type { MediaItem } from './media';

/** Warns before leaving the tab with unsaved changes. */
export function useUnsaved(dirty: boolean) {
  useEffect(() => {
    if (!dirty) return;
    const h = (e: BeforeUnloadEvent) => e.preventDefault();
    addEventListener('beforeunload', h);
    return () => removeEventListener('beforeunload', h);
  }, [dirty]);
}

export function ItemForm({ resourceKey, id, initial, options, media, locked }: { resourceKey: string; id: string | null; initial: Values; options: Options; media: Record<string, MediaItem>; locked?: boolean }) {
  const r = resource(resourceKey)!;
  const router = useRouter();
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [dirty, setDirty] = useState(false);
  const [pending, start] = useTransition();
  useUnsaved(dirty);

  const slugField = r.fields.find((f) => f.type === 'slug');
  const set = (name: string, v: unknown) => {
    setDirty(true);
    setValues((old) => {
      const next = { ...old, [name]: v };
      // New items: keep the web address in step with the title until it is edited by hand.
      if (!id && slugField && name === slugField.from && (!old[slugField.name] || old[slugField.name] === slugify(String(old[name] ?? '')))) next[slugField.name] = slugify(String(v ?? ''));
      return next;
    });
  };

  const save = (status?: string) =>
    start(async () => {
      const payload = status ? { ...values, status } : values;
      try {
        const res = await saveItem(resourceKey, id, payload);
        if (!res.ok) {
          setErrors(res.errors);
          toast.error(res.message);
          const first = Object.keys(res.errors)[0];
          if (first) requestAnimationFrame(() => document.getElementById(`f-${first.replace(/\W+/g, '-')}`)?.focus());
          return;
        }
        setErrors({});
        setDirty(false);
        setValues((v) => ({ ...v, ...(status && { status }), ...(res.slug && { slug: res.slug }) }));
        toast.success(payload.status === 'DRAFT' ? 'Draft saved.' : 'Saved and live.');
        if (!id) router.replace(`/admin/c/${resourceKey}/${res.id}`);
        else router.refresh();
      } catch (e) {
        toast.error(e instanceof Error && e.message.length < 120 ? e.message : 'Could not save. Please try again.');
      }
    });

  const ctx = { options, media, errors };
  const render = (g: 'main' | 'side' | 'seo') =>
    r.fields.filter((f) => (f.group ?? 'main') === g && !(locked && ['slug', 'status'].includes(f.name))).map((f) => <FieldInput key={f.name} field={f} value={values[f.name]} onChange={(v) => set(f.name, v)} ctx={ctx} all={values} />);
  const hasStatus = r.fields.some((f) => f.name === 'status') && !locked;
  const path = id && r.path ? r.path(values) : null;
  const seo = render('seo');

  return (
    <form noValidate onSubmit={(e) => { e.preventDefault(); save(); }}>
      <div className="sticky top-0 z-20 -mx-4 mb-6 flex flex-wrap items-center gap-2 border-b border-a-line bg-a-bg/95 px-4 py-3 backdrop-blur sm:-mx-8 sm:px-8">
        <Button asChild variant="ghost" size="icon"><Link href={`/admin/c/${r.key}`} aria-label={`Back to ${r.label}`}><ArrowLeft /></Link></Button>
        <h1 className="mr-auto min-w-0 truncate text-xl font-bold">{String(values[r.title] || `New ${r.singular}`)}</h1>
        {path && (
          <Button asChild variant="outline" onClick={(e) => { if (dirty) { e.preventDefault(); toast('Save your changes first, then preview.'); } }}>
            <a href={`/api/admin/preview?path=${encodeURIComponent(path)}`} target="_blank" rel="noreferrer"><Eye /> Preview</a>
          </Button>
        )}
        {hasStatus && values.status !== 'PUBLISHED' && <Button type="button" variant="outline" disabled={pending} onClick={() => save('DRAFT')}>Save draft</Button>}
        <Button type="button" variant="accent" disabled={pending} onClick={() => save(hasStatus ? 'PUBLISHED' : undefined)}>{pending ? 'Saving...' : hasStatus && values.status !== 'PUBLISHED' ? 'Publish' : 'Save'}</Button>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <Card className="space-y-5 p-5">{render('main')}</Card>
        <div className="space-y-6">
          <Card className="space-y-5 p-5">{render('side')}</Card>
          {seo.length > 0 && (
            <Card className="p-5">
              <details>
                <summary className="cursor-pointer font-bold">Search and sharing (SEO)</summary>
                <div className="mt-4 space-y-5">{seo}</div>
              </details>
            </Card>
          )}
          {id && !locked && (
            <Confirm
              title={`Delete this ${r.singular}?`} text="This cannot be undone. To hide it instead, set the status to Draft." action="Delete"
              onConfirm={async () => {
                const res = await deleteItem(r.key, id);
                if (!res.ok) return void toast.error(res.message);
                setDirty(false);
                toast.success('Deleted.');
                router.replace(`/admin/c/${r.key}`);
              }}
            >
              <Button type="button" variant="danger"><Trash2 /> Delete {r.singular}</Button>
            </Confirm>
          )}
        </div>
      </div>
    </form>
  );
}
