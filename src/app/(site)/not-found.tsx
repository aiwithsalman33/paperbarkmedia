import Link from 'next/link';
import { getT } from '@/lib/data';

export default async function NotFound() {
  const t = await getT();
  return (
    <div className="wrap flex min-h-[80svh] flex-col justify-end pt-44 pb-24">
      <p className="mb-5 font-semibold">404</p>
      <h1 className="display h-xl max-w-[14ch]">{t('notFound.title')}</h1>
      <p className="quiet mt-6 max-w-xl text-lg">{t('notFound.text')}</p>
      <Link href="/" className="btn btn-accent mt-10 self-start">{t('notFound.button')}</Link>
    </div>
  );
}
