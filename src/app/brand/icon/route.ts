import sharp from 'sharp';
import { getSettings } from '@/lib/data';
import { getFile } from '@/lib/storage';

export const dynamic = 'force-dynamic';

export async function GET() {
  const s = await getSettings();
  const media = s.media[s.general.faviconId];
  const png = media
    ? await sharp(await getFile(media.url)).resize(96, 96, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png({ palette: true }).toBuffer()
    : await sharp({ create: { width: 96, height: 96, channels: 4, background: s.brand.accent } }).png({ palette: true }).toBuffer();
  return new Response(new Uint8Array(png), { headers: { 'content-type': 'image/png', 'cache-control': 'public, max-age=3600' } });
}
