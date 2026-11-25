import sharp from 'sharp';

export class InvalidImage extends Error {}
export type Crop = { x: number; y: number; width: number; height: number };

const ALLOWED = ['jpeg', 'png', 'webp', 'gif', 'heif'];
const LIMIT = { limitInputPixels: 60_000_000 };

/** Checks the real file contents (not its name), applies the crop (fractions 0-1), resizes and converts to WebP. Strips all metadata. */
export async function processImage(input: Buffer, crop?: Crop) {
  let upright;
  try {
    const meta = await sharp(input, LIMIT).metadata();
    if (!meta.format || !ALLOWED.includes(meta.format)) throw new InvalidImage();
    upright = await sharp(input, LIMIT).rotate().png().toBuffer({ resolveWithObject: true });
  } catch {
    throw new InvalidImage();
  }
  const { width: W, height: H } = upright.info;
  let img = sharp(upright.data);
  if (crop && [crop.x, crop.y, crop.width, crop.height].every((n) => Number.isFinite(n) && n >= 0 && n <= 1)) {
    const left = Math.min(W - 1, Math.round(crop.x * W));
    const top = Math.min(H - 1, Math.round(crop.y * H));
    const width = Math.max(1, Math.min(W - left, Math.round(crop.width * W)));
    const height = Math.max(1, Math.min(H - top, Math.round(crop.height * H)));
    img = img.extract({ left, top, width, height });
  }
  const { data, info } = await img.resize(2400, 2400, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 82 }).toBuffer({ resolveWithObject: true });
  return { data, width: info.width, height: info.height };
}
