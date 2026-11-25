import sharp from 'sharp';
import { db } from '@/lib/db';
import { getFile } from '@/lib/storage';

// Sharing image: 1200 x 630 JPEG, because some apps do not show WebP previews.
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const media = await db.media.findUnique({ where: { id: (await params).id } });
  if (!media) return new Response('Not found', { status: 404 });
  try {
    const src = await getFile(media.url);
    const [bg, fg] = await Promise.all([
      sharp(src).flatten({ background: '#05070D' }).resize(1200, 630, { fit: 'cover' }).blur(40).modulate({ brightness: 0.45 }).toBuffer(),
      sharp(src).resize(1200, 630, { fit: 'inside' }).toBuffer(),
    ]);
    const out = await sharp(bg).composite([{ input: fg, gravity: 'centre' }]).jpeg({ quality: 82 }).toBuffer();
    return new Response(new Uint8Array(out), { headers: { 'content-type': 'image/jpeg', 'cache-control': 'public, max-age=604800' } });
  } catch {
    return new Response('Not found', { status: 404 });
  }
}
