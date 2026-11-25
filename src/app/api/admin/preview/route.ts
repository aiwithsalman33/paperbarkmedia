import { draftMode } from 'next/headers';
import { redirect } from 'next/navigation';
import { getUser } from '@/lib/auth';

// Signed-in staff only: switches on draft mode, then opens the page.
export async function GET(req: Request) {
  if (!(await getUser())) return new Response('Please sign in.', { status: 401 });
  const path = new URL(req.url).searchParams.get('path') ?? '/';
  (await draftMode()).enable();
  redirect(/^\/(?![/\\])/.test(path) ? path : '/');
}
