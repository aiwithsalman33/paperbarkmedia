import { randomBytes } from 'node:crypto';
import { revalidateTag } from 'next/cache';
import { type NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getUser } from '@/lib/auth';
import { audit } from '@/lib/audit';
import { CONTENT_TAG } from '@/lib/data';
import { sameOrigin } from '@/lib/form-handler';
import { InvalidImage, processImage } from '@/lib/images';
import { putFile } from '@/lib/storage';

const MAX = 10 * 1024 * 1024;
const PER_PAGE = 24;

export async function GET(req: NextRequest) {
  if (!(await getUser())) return NextResponse.json({ error: 'Please sign in.' }, { status: 401 });
  const p = req.nextUrl.searchParams;
  const q = (p.get('q') ?? '').slice(0, 100);
  const page = Math.max(1, Number(p.get('page')) || 1);
  const where = q ? { OR: [{ alt: { contains: q, mode: 'insensitive' as const } }, { filename: { contains: q, mode: 'insensitive' as const } }] } : {};
  const [items, total] = await Promise.all([db.media.findMany({ where, orderBy: { createdAt: 'desc' }, skip: (page - 1) * PER_PAGE, take: PER_PAGE }), db.media.count({ where })]);
  return NextResponse.json({ items, page, pages: Math.max(1, Math.ceil(total / PER_PAGE)), total });
}

export async function POST(req: NextRequest) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: 'Please sign in.' }, { status: 401 });
  if (!sameOrigin(req)) return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  if (Number(req.headers.get('content-length') ?? 0) > MAX + 100_000) return NextResponse.json({ error: 'Images must be 10 MB or smaller.' }, { status: 413 });
  const form = await req.formData().catch(() => null);
  const file = form?.get('file');
  const alt = String(form?.get('alt') ?? '').trim().slice(0, 300);
  if (!(file instanceof File)) return NextResponse.json({ error: 'Choose an image.' }, { status: 400 });
  if (file.size > MAX) return NextResponse.json({ error: 'Images must be 10 MB or smaller.' }, { status: 413 });
  if (!alt) return NextResponse.json({ error: 'Describe the image for people who cannot see it.' }, { status: 400 });

  try {
    const crop = form?.get('crop') ? JSON.parse(String(form.get('crop'))) : undefined;
    const img = await processImage(Buffer.from(await file.arrayBuffer()), crop);
    const now = new Date();
    const key = `${now.getUTCFullYear()}/${String(now.getUTCMonth() + 1).padStart(2, '0')}/${randomBytes(10).toString('hex')}.webp`;
    const url = await putFile(key, img.data);
    const filename = file.name.replace(/[^\p{L}\p{M}\p{N}._ -]+/gu, '').slice(0, 120) || 'image';
    const media = await db.media.create({ data: { url, filename, alt, width: img.width, height: img.height, size: img.data.length, mime: 'image/webp' } });
    await audit(user, 'upload', 'Media', media.id, filename);
    revalidateTag(CONTENT_TAG, { expire: 0 });
    return NextResponse.json({ media });
  } catch (e) {
    if (e instanceof InvalidImage || e instanceof SyntaxError) return NextResponse.json({ error: 'Use a JPG, PNG, WebP, AVIF or GIF image.' }, { status: 415 });
    console.error('Upload failed', e);
    return NextResponse.json({ error: 'The upload failed. Please try again.' }, { status: 500 });
  }
}
