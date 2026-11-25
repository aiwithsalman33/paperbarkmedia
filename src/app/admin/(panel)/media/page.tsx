import { MediaLibrary } from '@/components/admin/media';
import { requireUser } from '@/lib/auth';

export default async function MediaPage() {
  await requireUser();
  return (
    <>
      <h1 className="mb-1 text-2xl font-bold">Media library</h1>
      <p className="mb-5 text-a-muted">Images are cropped, resized and converted to WebP for you. Every image needs a description.</p>
      <MediaLibrary />
    </>
  );
}
