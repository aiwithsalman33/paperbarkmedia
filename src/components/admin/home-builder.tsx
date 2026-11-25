'use client';

import { useEffect, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { closestCenter, DndContext, KeyboardSensor, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import { arrayMove, SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { ChevronDown, GripVertical, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import type { Values } from '@/lib/fields';
import { addSection, deleteSection, reorderSections, saveSection, toggleSection } from '@/lib/actions/content';
import { SECTIONS } from '@/lib/home-sections';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Confirm } from './confirm';
import { FieldInput } from './field-input';
import { useUnsaved } from './item-form';
import type { MediaItem } from './media';

type Section = { id: string; type: string; visible: boolean; content: Values };

export function HomeBuilder({ sections, media }: { sections: Section[]; media: Record<string, MediaItem> }) {
  const [list, setList] = useState(sections);
  const [type, setType] = useState('');
  const [, start] = useTransition();
  const router = useRouter();
  useEffect(() => setList(sections), [sections]);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));

  return (
    <div className="max-w-3xl space-y-4">
      <DndContext
        id="home-sections"
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={({ active, over }) => {
          if (!over || active.id === over.id) return;
          const next = arrayMove(list, list.findIndex((s) => s.id === active.id), list.findIndex((s) => s.id === over.id));
          setList(next);
          start(async () => {
            const r = await reorderSections(next.map((s) => s.id));
            if (r.ok) toast.success('New order is live.');
            else toast.error('Could not save the order.');
          });
        }}
      >
        <SortableContext items={list.map((s) => s.id)} strategy={verticalListSortingStrategy}>
          {list.map((s) => <SectionCard key={s.id} section={s} media={media} onChanged={() => router.refresh()} />)}
        </SortableContext>
      </DndContext>
      <div className="flex gap-2">
        <Select value={type} onChange={(e) => setType(e.target.value)} aria-label="Section type" className="max-w-64">
          <option value="">Choose a section to add</option>
          {Object.entries(SECTIONS).map(([k, d]) => <option key={k} value={k}>{d.label}</option>)}
        </Select>
        <Button type="button" disabled={!type} onClick={() => start(async () => { const r = await addSection(type); toast[r.ok ? 'success' : 'error'](r.message ?? ''); setType(''); router.refresh(); })}><Plus /> Add</Button>
      </div>
    </div>
  );
}

function SectionCard({ section, media, onChanged }: { section: Section; media: Record<string, MediaItem>; onChanged: () => void }) {
  const def = SECTIONS[section.type];
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id: section.id });
  const [open, setOpen] = useState(false);
  const [visible, setVisible] = useState(section.visible);
  const [values, setValues] = useState(section.content);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [dirty, setDirty] = useState(false);
  const [pending, start] = useTransition();
  useUnsaved(dirty);
  if (!def) return null;

  return (
    <div ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition }} className="rounded-xl border border-a-line bg-white">
      <div className="flex items-center gap-2 p-3 sm:gap-3">
        <button type="button" className="cursor-grab touch-none rounded p-1.5 hover:bg-black/5" aria-label={`Move ${def.label}`} {...attributes} {...listeners}><GripVertical className="size-5" /></button>
        <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 text-left">
          <span className="min-w-0 flex-1">
            <span className={cn('block font-bold', !visible && 'text-a-muted')}>{def.label}</span>
            <span className="block truncate text-sm text-a-muted">{String(values.title || def.help)}</span>
          </span>
          <ChevronDown className={cn('size-5 shrink-0 transition-transform', open && 'rotate-180')} />
        </button>
        <Switch
          checked={visible}
          aria-label={`Show ${def.label}`}
          onCheckedChange={(v) => {
            setVisible(v);
            start(async () => {
              await toggleSection(section.id, v);
              toast.success(v ? 'Section is live.' : 'Section hidden.');
              onChanged();
            });
          }}
        />
      </div>
      {open && (
        <div className="space-y-5 border-t border-a-line p-5">
          {def.fields.map((f) => <FieldInput key={f.name} field={f} path={f.name} value={values[f.name]} onChange={(v) => { setDirty(true); setValues((o) => ({ ...o, [f.name]: v })); }} ctx={{ options: {}, media, errors }} />)}
          <div className="flex justify-between gap-2">
            <Confirm title={`Delete the ${def.label} section?`} text="Its text will be lost. To keep it, hide it instead." action="Delete" onConfirm={async () => { await deleteSection(section.id); toast.success('Section deleted.'); onChanged(); }}>
              <Button type="button" variant="danger"><Trash2 /> Delete</Button>
            </Confirm>
            <Button
              type="button" variant="accent" disabled={pending}
              onClick={() => start(async () => {
                const r = await saveSection(section.id, values);
                if (!r.ok) {
                  setErrors(r.errors);
                  return void toast.error(r.message);
                }
                setErrors({});
                setDirty(false);
                toast.success('Saved and live.');
                onChanged();
              })}
            >
              {pending ? 'Saving...' : 'Save section'}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
