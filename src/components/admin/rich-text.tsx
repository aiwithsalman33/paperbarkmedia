'use client';

import { useState } from 'react';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Image from '@tiptap/extension-image';
import { Bold, Heading2, Heading3, ImagePlus, Italic, Link2, List, ListOrdered, Quote, Redo2, Undo2, Unlink } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Input, Label } from '@/components/ui/input';
import { MediaPicker } from './media';

export function RichText({ id, value, onChange, label }: { id: string; value: string; onChange: (html: string) => void; label: string }) {
  const [picker, setPicker] = useState(false);
  const [link, setLink] = useState<string | null>(null);
  const editor = useEditor({
    extensions: [StarterKit.configure({ heading: { levels: [2, 3] }, link: { openOnClick: false } }), Image],
    content: value,
    immediatelyRender: false,
    shouldRerenderOnTransaction: true,
    editorProps: { attributes: { id, role: 'textbox', 'aria-multiline': 'true', 'aria-label': label, class: 'rich-editor' } },
    onUpdate: ({ editor: e }) => onChange(e.isEmpty ? '' : e.getHTML()),
  });
  if (!editor) return <div className="h-56 rounded-lg border border-a-line bg-white" />;

  const tools = [
    ['Heading', Heading2, () => editor.chain().focus().toggleHeading({ level: 2 }).run(), editor.isActive('heading', { level: 2 })],
    ['Small heading', Heading3, () => editor.chain().focus().toggleHeading({ level: 3 }).run(), editor.isActive('heading', { level: 3 })],
    ['Bold', Bold, () => editor.chain().focus().toggleBold().run(), editor.isActive('bold')],
    ['Italic', Italic, () => editor.chain().focus().toggleItalic().run(), editor.isActive('italic')],
    ['Bullet list', List, () => editor.chain().focus().toggleBulletList().run(), editor.isActive('bulletList')],
    ['Numbered list', ListOrdered, () => editor.chain().focus().toggleOrderedList().run(), editor.isActive('orderedList')],
    ['Quote', Quote, () => editor.chain().focus().toggleBlockquote().run(), editor.isActive('blockquote')],
    ['Link', Link2, () => setLink((editor.getAttributes('link').href as string) ?? ''), editor.isActive('link')],
    ['Remove link', Unlink, () => editor.chain().focus().unsetLink().run(), false],
    ['Image', ImagePlus, () => setPicker(true), false],
    ['Undo', Undo2, () => editor.chain().focus().undo().run(), false],
    ['Redo', Redo2, () => editor.chain().focus().redo().run(), false],
  ] as const;

  return (
    <div className="overflow-hidden rounded-lg border border-a-line bg-white">
      <div className="flex flex-wrap gap-0.5 border-b border-a-line bg-a-bg p-1" role="toolbar" aria-label={`${label} formatting`}>
        {tools.map(([name, Icon, run, active]) => (
          <button key={name} type="button" title={name} aria-label={name} aria-pressed={active} onClick={run} className={cn('cursor-pointer rounded-md p-2 hover:bg-black/10', active && 'bg-a-ink text-white hover:bg-a-ink')}>
            <Icon className="size-4" />
          </button>
        ))}
      </div>
      <EditorContent editor={editor} />
      <MediaPicker open={picker} onOpenChange={setPicker} onPick={(m) => editor.chain().focus().setImage({ src: m.url, alt: m.alt }).run()} />
      <Dialog open={link !== null} onOpenChange={(o) => !o && setLink(null)}>
        <DialogContent title="Add a link">
          <Label htmlFor={`${id}-link`}>Link</Label>
          <Input id={`${id}-link`} value={link ?? ''} onChange={(e) => setLink(e.target.value)} placeholder="https:// or /contact" />
          <Button type="button" className="mt-4" onClick={() => { if (link) editor.chain().focus().extendMarkRange('link').setLink({ href: link }).run(); setLink(null); }}>Apply</Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}
