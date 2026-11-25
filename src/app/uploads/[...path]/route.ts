import { getFile } from '@/lib/storage';

// In production Nginx serves /uploads directly. This covers local development and the image optimiser.
export async function GET(_: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const key = (await params).path.join('/');
  if (!/^[\w/-]+\.webp$/.test(key)) return new Response('Not found', { status: 404 });
  try {
    const data = await getFile('/uploads/' + key);
    return new Response(new Uint8Array(data), { headers: { 'content-type': 'image/webp', 'cache-control': 'public, max-age=31536000, immutable', 'x-content-type-options': 'nosniff' } });
  } catch {
    return new Response('Not found', { status: 404 });
  }
}
