import { revalidateTag } from 'next/cache';
import { type NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getUser } from '@/lib/auth';
import { audit } from '@/lib/audit';
import { CONTENT_TAG } from '@/lib/data';
import { sameOrigin } from '@/lib/form-handler';
import { removeFile } from '@/lib/storage';

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: NextRequest, { params }: Ctx) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: 'Please sign in.' }, { status: 401 });
  if (!sameOrigin(req)) return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  const alt = String((await req.json().catch(() => ({}))).alt ?? '').trim().slice(0, 300);
  if (!alt) return NextResponse.json({ error: 'Describe the image for people who cannot see it.' }, { status: 400 });
  const media = await db.media.update({ where: { id: (await params).id }, data: { alt } }).catch(() => null);
  if (!media) return NextResponse.json({ error: 'Not found.' }, { status: 404 });
  await audit(user, 'update', 'Media', media.id, media.filename);
  revalidateTag(CONTENT_TAG, { expire: 0 });
  return NextResponse.json({ media });
}

export async function DELETE(req: NextRequest, { params }: Ctx) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: 'Please sign in.' }, { status: 401 });
  if (!sameOrigin(req)) return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  const { id } = await params;
  const media = await db.media.findUnique({ where: { id }, include: { _count: true } });
  if (!media) return NextResponse.json({ error: 'Not found.' }, { status: 404 });

  // Also look inside settings, homepage sections, sharing images and article text.
  const like = `%${id}%`;
  const og = { where: { ogImageId: id } };
  const inText = { contains: media.url };
  const counts = await Promise.all([
    db.$queryRaw<{ n: number }[]>`SELECT ((SELECT count(*) FROM "SiteSetting" WHERE value::text LIKE ${like}) + (SELECT count(*) FROM "HomepageSection" WHERE content::text LIKE ${like} OR content::text LIKE ${`%${media.url}%`}))::int AS n`.then((r) => r[0].n),
    db.release.count({ where: { bannerId: id } }),
    db.page.count(og), db.release.count(og), db.artist.count(og), db.video.count(og), db.service.count(og), db.blogPost.count(og),
    db.page.count({ where: { body: inText } }), db.blogPost.count({ where: { body: inText } }), db.release.count({ where: { description: inText } }), db.artist.count({ where: { bio: inText } }), db.service.count({ where: { body: inText } }),
  ]);
  const uses = [...Object.values(media._count), ...counts].reduce((a, b) => a + b, 0);
  if (uses) return NextResponse.json({ error: `This image is used in ${uses} place${uses > 1 ? 's' : ''}. Replace it there first.` }, { status: 409 });

  await db.media.delete({ where: { id } });
  await removeFile(media.url);
  await audit(user, 'delete', 'Media', id, media.filename);
  revalidateTag(CONTENT_TAG, { expire: 0 });
  return NextResponse.json({ ok: true });
}
