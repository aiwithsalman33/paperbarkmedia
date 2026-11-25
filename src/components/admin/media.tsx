'use client';

/* eslint-disable @next/next/no-img-element */
import { useCallback, useEffect, useRef, useState } from 'react';
import ReactCrop, { type PercentCrop } from 'react-image-crop';
import 'react-image-crop/dist/ReactCrop.css';
import { ImagePlus, Trash2, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Input, Label, Select } from '@/components/ui/input';
import { Confirm } from './confirm';

export type MediaItem = { id: string; url: string; alt: string; filename: string; width: number; height: number; size: number };

const RATIOS = [['', 'Free crop'], ['1', 'Square (covers)'], ['1.7778', 'Wide 16:9'], ['0.8', 'Portrait 4:5'], ['1.9048', 'Sharing 1200 x 630']];

function UploadPanel({ onDone }: { onDone: (m: MediaItem) => void }) {
  const [file, setFile] = useState<File | null>(null);
  const [src, setSrc] = useState('');
  const [alt, setAlt] = useState('');
  const [crop, setCrop] = useState<PercentCrop>();
  const [ratio, setRatio] = useState('');
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!file) return setSrc('');
    const u = URL.createObjectURL(file);
    setSrc(u);
    return () => URL.revokeObjectURL(u);
  }, [file]);

  function choose(f?: File | null) {
    if (!f) return;
    if (!f.type.startsWith('image/')) return toast.error('Choose an image file.');
    if (f.size > 10 * 1024 * 1024) return toast.error('Images must be 10 MB or smaller.');
    setFile(f);
    setCrop(undefined);
  }

  async function send() {
    if (!file) return;
    if (!alt.trim()) return toast.error('Describe the image first.');
    setBusy(true);
    const body = new FormData();
    body.set('file', file);
    body.set('alt', alt);
    if (crop && crop.width > 1 && crop.height > 1) body.set('crop', JSON.stringify({ x: crop.x / 100, y: crop.y / 100, width: crop.width / 100, height: crop.height / 100 }));
    try {
      const res = await fetch('/api/admin/media', { method: 'POST', body });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      toast.success('Image uploaded.');
      setFile(null);
      setAlt('');
      onDone(json.media);
    } catch (e) {
      toast.error(e instanceof Error && e.message ? e.message : 'The upload failed.');
    }
    setBusy(false);
  }

  return (
    <div className="rounded-xl border-2 border-dashed border-a-line bg-a-bg p-4" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); choose(e.dataTransfer.files[0]); }}>
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp,image/avif,image/gif" className="sr-only" tabIndex={-1} aria-label="Image file" onChange={(e) => { choose(e.target.files?.[0]); e.target.value = ''; }} />
      {!file ? (
        <div className="flex flex-wrap items-center gap-3">
          <Button type="button" onClick={() => input.current?.click()}><Upload /> Upload image</Button>
          <p className="text-sm text-a-muted">or drop one here. JPG, PNG, WebP, AVIF or GIF, up to 10 MB.</p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="max-w-60">
            <Label htmlFor="ratio">Crop shape</Label>
            <Select id="ratio" value={ratio} onChange={(e) => { setRatio(e.target.value); setCrop(undefined); }}>
              {RATIOS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </Select>
          </div>
          <ReactCrop crop={crop} onChange={(_, p) => setCrop(p)} aspect={ratio ? Number(ratio) : undefined}>
            <img src={src} alt="" className="max-h-72" />
          </ReactCrop>
          <p className="text-sm text-a-muted">Drag on the image to crop it, or leave it whole.</p>
          <div>
            <Label htmlFor="alt">Image description *</Label>
            <Input id="alt" value={alt} onChange={(e) => setAlt(e.target.value)} placeholder="For example: Album cover showing a temple at sunrise" />
          </div>
          <div className="flex gap-2">
            <Button type="button" onClick={send} disabled={busy}>{busy ? 'Uploading...' : 'Save image'}</Button>
            <Button type="button" variant="outline" onClick={() => setFile(null)}>Cancel</Button>
          </div>
        </div>
      )}
    </div>
  );
}

function useMedia() {
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<{ items: MediaItem[]; pages: number; total: number }>();
  const load = useCallback(async () => {
    const res = await fetch(`/api/admin/media?q=${encodeURIComponent(q)}&page=${page}`);
    if (res.ok) setData(await res.json());
  }, [q, page]);
  useEffect(() => {
    const t = setTimeout(load, 200);
    return () => clearTimeout(t);
  }, [load]);
  return { q, setQ: (v: string) => { setQ(v); setPage(1); }, page, setPage, data, load };
}

const Pager = ({ page, pages, setPage }: { page: number; pages: number; setPage: (n: number) => void }) =>
  pages > 1 ? (
    <div className="mt-4 flex items-center justify-center gap-3 text-sm">
      <Button type="button" variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Button>
      Page {page} of {pages}
      <Button type="button" variant="outline" size="sm" disabled={page >= pages} onClick={() => setPage(page + 1)}>Next</Button>
    </div>
  ) : null;

export function MediaLibrary() {
  const { q, setQ, page, setPage, data, load } = useMedia();
  const [edit, setEdit] = useState<MediaItem | null>(null);
  return (
    <div className="space-y-5">
      <UploadPanel onDone={load} />
      <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search images" aria-label="Search images" className="max-w-sm" />
      {data && !data.items.length && <p className="text-a-muted">No images found.</p>}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {data?.items.map((m) => (
          <button key={m.id} type="button" onClick={() => setEdit(m)} className="cursor-pointer overflow-hidden rounded-xl border border-a-line bg-white text-left hover:border-a-ink">
            <img src={m.url} alt={m.alt} loading="lazy" className="aspect-square w-full bg-stone-800 object-contain" />
            <span className="block truncate px-3 py-2 text-sm">{m.alt}</span>
          </button>
        ))}
      </div>
      {data && <Pager page={page} pages={data.pages} setPage={setPage} />}
      <Dialog open={!!edit} onOpenChange={(o) => !o && setEdit(null)}>
        {edit && (
          <DialogContent title="Image details">
            <img src={edit.url} alt={edit.alt} className="mb-4 max-h-72 w-full rounded-lg bg-stone-800 object-contain" />
            <p className="mb-4 text-sm text-a-muted">{edit.filename}, {edit.width} x {edit.height}, {Math.round(edit.size / 1024)} KB</p>
            <Label htmlFor="edit-alt">Image description *</Label>
            <Input id="edit-alt" value={edit.alt} onChange={(e) => setEdit({ ...edit, alt: e.target.value })} />
            <div className="mt-4 flex justify-between gap-2">
              <Confirm
                title="Delete this image?" text="This cannot be undone. Images in use are protected." action="Delete"
                onConfirm={async () => {
                  const res = await fetch(`/api/admin/media/${edit.id}`, { method: 'DELETE' });
                  if (!res.ok) return void toast.error((await res.json()).error);
                  toast.success('Deleted.');
                  setEdit(null);
                  load();
                }}
              >
                <Button type="button" variant="danger"><Trash2 /> Delete</Button>
              </Confirm>
              <Button
                type="button"
                onClick={async () => {
                  const res = await fetch(`/api/admin/media/${edit.id}`, { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ alt: edit.alt }) });
                  if (!res.ok) return void toast.error((await res.json()).error);
                  toast.success('Saved.');
                  setEdit(null);
                  load();
                }}
              >
                Save
              </Button>
            </div>
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}

export function MediaPicker({ open, onOpenChange, onPick }: { open: boolean; onOpenChange: (o: boolean) => void; onPick: (m: MediaItem) => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {open && (
        <DialogContent title="Choose an image" className="max-w-3xl">
          <PickerBody onPick={(m) => { onPick(m); onOpenChange(false); }} />
        </DialogContent>
      )}
    </Dialog>
  );
}

function PickerBody({ onPick }: { onPick: (m: MediaItem) => void }) {
  const { q, setQ, page, setPage, data } = useMedia();
  return (
    <div className="space-y-4">
      <UploadPanel onDone={onPick} />
      <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search images" aria-label="Search images" />
      <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
        {data?.items.map((m) => (
          <button key={m.id} type="button" onClick={() => onPick(m)} className="cursor-pointer overflow-hidden rounded-lg border border-a-line hover:border-a-ink" aria-label={`Choose ${m.alt}`}>
            <img src={m.url} alt="" loading="lazy" className="aspect-square w-full bg-stone-800 object-contain" />
          </button>
        ))}
      </div>
      {data && <Pager page={page} pages={data.pages} setPage={setPage} />}
    </div>
  );
}

export function MediaField({ id, value, initial, onChange, invalid }: { id: string; value: string; initial?: MediaItem; onChange: (id: string | null) => void; invalid?: boolean }) {
  const [open, setOpen] = useState(false);
  const [item, setItem] = useState<MediaItem | undefined>(initial);
  const shown = value && item?.id === value ? item : undefined;
  return (
    <div className="flex items-center gap-3">
      <button id={id} type="button" aria-invalid={invalid || undefined} onClick={() => setOpen(true)} className="flex size-24 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-lg border border-a-line bg-a-bg aria-invalid:border-red-600" aria-label={shown ? `Change image: ${shown.alt}` : 'Choose image'}>
        {shown ? <img src={shown.url} alt="" className="size-full bg-stone-800 object-contain" /> : <ImagePlus className="size-6 text-a-muted" />}
      </button>
      <div className="flex flex-col items-start gap-1">
        <Button type="button" variant="outline" size="sm" onClick={() => setOpen(true)}>{shown ? 'Change' : 'Choose'}</Button>
        {shown && <Button type="button" variant="ghost" size="sm" onClick={() => onChange(null)}>Remove</Button>}
      </div>
      <MediaPicker open={open} onOpenChange={setOpen} onPick={(m) => { setItem(m); onChange(m.id); }} />
    </div>
  );
}
