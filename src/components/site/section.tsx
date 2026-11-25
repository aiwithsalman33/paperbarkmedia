import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import type { Img } from '@/lib/data';
import { cn, isExternal, safeHref } from '@/lib/utils';

/* eslint-disable @typescript-eslint/no-explicit-any */
export function SmartLink({ href, className, children }: { href?: string | null; className?: string; children: React.ReactNode }) {
  const h = safeHref(href);
  if (!h) return null;
  return isExternal(h) ? <a href={h} className={className} target="_blank" rel="noopener noreferrer">{children}</a> : <Link href={h} className={className}>{children}</Link>;
}

/** Heading block shared by all sections. */
export function Heading({ c, action, className }: { c: Record<string, any>; action?: boolean; className?: string }) {
  if (!c.title && !c.eyebrow) return null;
  return (
    <div className={cn('flex flex-wrap items-end justify-between gap-x-10 gap-y-5', className ?? 'mb-9 sm:mb-12')}>
      <div className="max-w-3xl">
        {c.eyebrow && <p className="mb-3 font-semibold">{c.eyebrow}</p>}
        {c.title && <h2 className="display h-lg">{c.title}</h2>}
        {c.titleTa && <p lang="ta" className="display mt-2 text-xl sm:text-2xl">{c.titleTa}</p>}
        {c.text && <p className="quiet mt-4 max-w-xl text-lg">{c.text}</p>}
      </div>
      {action && c.primaryLabel && <SmartLink href={c.primaryHref} className="arrow">{c.primaryLabel} <ArrowRight className="size-5" aria-hidden /></SmartLink>}
    </div>
  );
}

/** Photographic header at the top of every inner page. */
export function PageHero({ eyebrow, title, titleTa, intro, image }: { eyebrow?: string | null; title: string; titleTa?: string | null; intro?: string | null; image?: Img | null }) {
  return (
    <div className={cn('relative flex items-end overflow-hidden', image ? 'min-h-[min(72svh,44rem)]' : 'border-b border-line')}>
      {image && <Image src={image.url} alt="" fill sizes="100vw" quality={75} preload fetchPriority="high" className="object-cover" />}
      {image && <div className="absolute inset-0 bg-linear-to-t from-ink via-ink/45 to-ink/60" />}
      <div className="wrap relative pt-44 pb-12 sm:pb-16">
        {eyebrow && <p className="mb-4 font-semibold">{eyebrow}</p>}
        <h1 className="display h-xl max-w-[16ch]">{title}</h1>
        {titleTa && <p lang="ta" className="display mt-3 text-xl sm:text-3xl">{titleTa}</p>}
        {intro && <p className="mt-6 max-w-2xl text-lg sm:text-xl">{intro}</p>}
      </div>
    </div>
  );
}

/** Cards that staff add on a page, for example mission, vision or submission steps. */
export function Blocks({ title, blocks }: { title?: string | null; blocks: unknown }) {
  const list = (Array.isArray(blocks) ? blocks : []) as { title: string; text: string }[];
  if (!list.length) return null;
  return (
    <div>
      {title && <h2 className="display h-lg mb-10 sm:mb-14">{title}</h2>}
      <ul className="grid gap-x-12 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((b, i) => (
          <li key={i} className="border-t border-current/25 pt-6">
            <h3 className="display h-md mb-3">{b.title}</h3>
            <p className="quiet whitespace-pre-line text-lg">{b.text}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
