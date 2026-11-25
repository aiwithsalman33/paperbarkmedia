import Image from 'next/image';
import type { Img } from '@/lib/data';
import { cn } from '@/lib/utils';

/** Image with a plain fallback, so a missing picture never shows as broken. */
export function Cover({ img, label, sizes, className, ratio = 'aspect-square', priority, alt }: { img?: Img | null; label: string; sizes: string; className?: string; ratio?: string; priority?: boolean; alt?: string }) {
  return (
    <span className={cn('relative block overflow-hidden bg-surface text-paper', ratio, className)}>
      {img ? (
        <Image src={img.url} alt={alt ?? img.alt} fill sizes={sizes} quality={75} {...(priority ? { preload: true, fetchPriority: 'high' as const } : { fetchPriority: 'low' as const })} className="card-img object-cover" />
      ) : (
        <span className="absolute inset-0 flex items-end p-5">
          <span className="display h-md opacity-80" aria-hidden>{label}</span>
        </span>
      )}
    </span>
  );
}
