import { Eye } from 'lucide-react';
import { HomeBuilder } from '@/components/admin/home-builder';
import { Button } from '@/components/ui/button';
import { loadMedia } from '@/lib/admin-data';
import { requireUser } from '@/lib/auth';
import { db } from '@/lib/db';
import type { Values } from '@/lib/fields';

export default async function HomepageEditor() {
  await requireUser();
  const rows = await db.homepageSection.findMany({ orderBy: { sortOrder: 'asc' } });
  const sections = rows.map((s) => ({ id: s.id, type: s.type, visible: s.visible, content: (s.content ?? {}) as Values }));
  const media = JSON.parse(JSON.stringify(await loadMedia(sections.map((s) => s.content.imageId))));
  return (
    <>
      <div className="mb-1 flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Homepage</h1>
        <Button asChild variant="outline"><a href="/api/admin/preview?path=/" target="_blank" rel="noreferrer"><Eye /> Preview</a></Button>
      </div>
      <p className="mb-5 text-a-muted">Drag to reorder. Use the switch to show or hide. Open a section to edit its text, images and buttons.</p>
      <HomeBuilder sections={sections} media={media} />
    </>
  );
}
