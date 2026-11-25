'use client';

import { closestCenter, DndContext, KeyboardSensor, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import { arrayMove, SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useRef } from 'react';
import { GripVertical, Plus, Trash2 } from 'lucide-react';
import type { Field, Values } from '@/lib/fields';
import { defaults } from '@/lib/fields';
import { formatDuration, slugify } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input, Label, Select, Textarea } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { MediaField, type MediaItem } from './media';
import { RichText } from './rich-text';

export type Options = Record<string, { value: string; label: string }[]>;
export type Ctx = { options: Options; media: Record<string, MediaItem>; errors: Record<string, string> };

type Props = { field: Field; value: unknown; onChange: (v: unknown) => void; ctx: Ctx; path?: string; all?: Values };

export function FieldInput({ field: f, value, onChange, ctx, path = f.name, all }: Props) {
  const id = `f-${path.replace(/\W+/g, '-')}`;
  const error = ctx.errors[path];
  const str = value === null || value === undefined ? '' : String(value);
  const described = [f.help && `${id}-help`, error && `${id}-error`].filter(Boolean).join(' ') || undefined;
  const common = { id, 'aria-invalid': error ? true : undefined, 'aria-describedby': described, required: f.required } as const;
  const text = (p: React.ComponentProps<'input'> = {}) => <Input {...common} value={str} onChange={(e) => onChange(e.target.value)} {...p} />;

  let input: React.ReactNode;
  switch (f.type) {
    case 'textarea': input = <Textarea {...common} value={str} onChange={(e) => onChange(e.target.value)} />; break;
    case 'list': input = <Textarea {...common} rows={5} value={Array.isArray(value) ? value.join('\n') : str} onChange={(e) => onChange(e.target.value.split('\n'))} />; break;
    case 'richtext': input = <RichText id={id} label={f.label} value={str} onChange={onChange} />; break;
    case 'number': input = text({ type: 'number', inputMode: 'numeric' }); break;
    case 'date': input = text({ type: 'date', value: str.slice(0, 10) }); break;
    case 'duration': input = text({ placeholder: '4:05', value: typeof value === 'number' ? formatDuration(value) : str }); break;
    case 'email': input = text({ type: 'email' }); break;
    case 'link': case 'embed': case 'youtube': input = text({ placeholder: f.type === 'link' ? 'https:// or /page' : 'https://', inputMode: 'url' }); break;
    case 'slug':
      input = (
        <div className="flex gap-2">
          {text()}
          {f.from && <Button type="button" variant="outline" onClick={() => onChange(slugify(String(all?.[f.from!] ?? '')))}>Make</Button>}
        </div>
      );
      break;
    case 'color':
      input = (
        <div className="flex gap-2">
          <input type="color" aria-label={`${f.label} picker`} value={/^#[0-9a-f]{6}$/i.test(str) ? str : '#F59A23'} onChange={(e) => onChange(e.target.value)} className="h-10 w-12 cursor-pointer rounded-lg border border-a-line bg-white p-1" />
          {text({ placeholder: '#F59A23' })}
        </div>
      );
      break;
    case 'boolean':
      return (
        <div>
          <div className="flex items-center justify-between gap-4">
            <Label htmlFor={id} className="mb-0">{f.label}</Label>
            <Switch id={id} checked={!!value} onCheckedChange={onChange} aria-describedby={described} />
          </div>
          {f.help && <p id={`${id}-help`} className="mt-1 text-[13px] text-a-muted">{f.help}</p>}
        </div>
      );
    case 'select': case 'relation':
      input = (
        <Select {...common} value={str} onChange={(e) => onChange(e.target.value || null)}>
          {(!f.required || f.type === 'relation' || !str) && <option value="">{f.required ? 'Choose one' : 'None'}</option>}
          {(f.options ?? ctx.options[f.source!] ?? []).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </Select>
      );
      break;
    case 'relations': input = <Relations id={id} value={(value as string[]) ?? []} options={ctx.options[f.source!] ?? []} onChange={onChange} />; break;
    case 'media': input = <MediaField id={id} value={str} initial={ctx.media[str]} onChange={onChange} invalid={!!error} />; break;
    case 'platformLinks': {
      const v = (value as Record<string, string>) ?? {};
      input = (
        <div className="grid gap-2 sm:grid-cols-2">
          {(ctx.options.platforms ?? []).map((p) => (
            <div key={p.value}>
              <label htmlFor={`${id}-${p.value}`} className="mb-1 block text-[13px] text-a-muted">{p.label}</label>
              <Input id={`${id}-${p.value}`} value={v[p.value] ?? ''} placeholder="https://" onChange={(e) => onChange({ ...v, [p.value]: e.target.value })} />
            </div>
          ))}
        </div>
      );
      break;
    }
    case 'repeater': input = <Repeater field={f} value={(value as Values[]) ?? []} onChange={onChange} ctx={ctx} path={path} />; break;
    default: input = text();
  }

  const group = ['repeater', 'platformLinks', 'relations', 'richtext'].includes(f.type);
  return (
    <div>
      {group ? <p className="mb-1.5 text-sm font-semibold">{f.label}{f.required && ' *'}</p> : <Label htmlFor={id}>{f.label}{f.required && ' *'}</Label>}
      {input}
      {f.help && <p id={`${id}-help`} className="mt-1 text-[13px] text-a-muted">{f.help}</p>}
      {error && <p id={`${id}-error`} className="mt-1 text-[13px] font-semibold text-red-700">{error}</p>}
    </div>
  );
}

function Relations({ id, value, options, onChange }: { id: string; value: string[]; options: { value: string; label: string }[]; onChange: (v: string[]) => void }) {
  const left = options.filter((o) => !value.includes(o.value));
  return (
    <div className="space-y-2">
      {value.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {value.map((v) => (
            <li key={v} className="flex items-center gap-1 rounded-full bg-stone-200 py-1 pr-1 pl-3 text-sm">
              {options.find((o) => o.value === v)?.label ?? 'Deleted'}
              <button type="button" className="cursor-pointer rounded-full p-1 hover:bg-black/10" aria-label={`Remove ${options.find((o) => o.value === v)?.label ?? ''}`} onClick={() => onChange(value.filter((x) => x !== v))}><Trash2 className="size-3.5" /></button>
            </li>
          ))}
        </ul>
      )}
      <Select id={id} value="" onChange={(e) => e.target.value && onChange([...value, e.target.value])} disabled={!left.length} aria-label="Add">
        <option value="">{left.length ? 'Add one' : 'Nothing left to add'}</option>
        {left.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </Select>
    </div>
  );
}

let rowSeq = 0;

function Repeater({ field, value, onChange, ctx, path }: { field: Field; value: Values[]; onChange: (v: Values[]) => void; ctx: Ctx; path: string }) {
  // Stable keys for dragging, kept beside the rows instead of inside the saved data.
  const keys = useRef<string[]>([]);
  while (keys.current.length < value.length) keys.current.push(`row-${++rowSeq}`);
  keys.current.length = value.length;
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));

  return (
    <div className="space-y-2">
      <DndContext
        id={`dnd-${path}`}
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={({ active, over }) => {
          if (!over || active.id === over.id) return;
          const from = keys.current.indexOf(String(active.id));
          const to = keys.current.indexOf(String(over.id));
          keys.current = arrayMove(keys.current, from, to);
          onChange(arrayMove(value, from, to));
        }}
      >
        <SortableContext items={[...keys.current]} strategy={verticalListSortingStrategy}>
          {value.map((row, i) => (
            <Row key={keys.current[i]} id={keys.current[i]} label={`${field.itemLabel ?? 'item'} ${i + 1}`} onRemove={() => { keys.current.splice(i, 1); onChange(value.filter((_, j) => j !== i)); }}>
              {field.fields!.map((sub) => (
                <FieldInput key={sub.name} field={sub} value={row[sub.name]} path={`${path}.${i}.${sub.name}`} ctx={ctx} onChange={(v) => onChange(value.map((r, j) => (j === i ? { ...r, [sub.name]: v } : r)))} />
              ))}
            </Row>
          ))}
        </SortableContext>
      </DndContext>
      <Button type="button" variant="outline" size="sm" onClick={() => onChange([...value, defaults(field.fields!)])}><Plus /> Add {field.itemLabel ?? 'item'}</Button>
    </div>
  );
}

function Row({ id, label, onRemove, children }: { id: string; label: string; onRemove: () => void; children: React.ReactNode }) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id });
  return (
    <div ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition }} className="flex gap-2 rounded-lg border border-a-line bg-a-bg p-3">
      <button type="button" className="mt-7 h-fit cursor-grab touch-none rounded p-1 hover:bg-black/10" aria-label={`Move ${label}`} {...attributes} {...listeners}><GripVertical className="size-4" /></button>
      <div className="grid flex-1 gap-3 sm:grid-cols-2">{children}</div>
      <button type="button" className="mt-7 h-fit cursor-pointer rounded p-1 text-red-700 hover:bg-red-100" aria-label={`Remove ${label}`} onClick={onRemove}><Trash2 className="size-4" /></button>
    </div>
  );
}
