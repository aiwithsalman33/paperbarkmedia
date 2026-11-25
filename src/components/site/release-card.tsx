import Link from 'next/link';
import type { ReleaseCardData, T } from '@/lib/data';
import { Cover } from './cover';

export function ReleaseCard({ r, t, sizes, level = 'h3' }: { r: ReleaseCardData; t: T; sizes?: string; level?: 'h2' | 'h3' }) {
  const H = level;
  return (
    <Link href={`/releases/${r.slug}`} className="block">
      <Cover img={r.cover} label={r.title} alt="" sizes={sizes ?? '(min-width: 1024px) 23vw, 50vw'} />
      <H className="display h-sm mt-4">{r.title}</H>
      {r.titleTa && <span lang="ta" className="block text-[15px]">{r.titleTa}</span>}
      <span className="quiet mt-0.5 block text-[15px]">{[r.subtitle || t(`type.${r.type}`), r.language].filter(Boolean).join(', ')}</span>
    </Link>
  );
}
