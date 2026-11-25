'use client';

import { useState } from 'react';
import Image from 'next/image';
import * as D from '@radix-ui/react-dialog';
import { Play, X } from 'lucide-react';
import type { VideoData } from '@/lib/data';
import { cn, formatDuration } from '@/lib/utils';

/** YouTube loads nothing until a visitor presses play. */
export function VideoGrid({ videos, labels, feature, level = 'h3' }: { videos: VideoData[]; labels: { play: string; close: string }; feature?: boolean; level?: 'h2' | 'h3' }) {
  const [active, setActive] = useState<VideoData | null>(null);
  const H = level;
  const lead = feature && videos.length > 2;
  return (
    <>
      <ul className={cn('grid gap-x-6 gap-y-10 sm:grid-cols-2', !lead && 'lg:grid-cols-3')}>
        {videos.map((v, i) => {
          const big = lead && i === 0;
          return (
            <li key={v.id} className={cn(big && 'sm:col-span-2')}>
              <button type="button" onClick={() => setActive(v)} className="relative block w-full cursor-pointer text-left">
                <span className={cn('relative block overflow-hidden bg-surface', big ? 'aspect-video sm:aspect-21/9' : 'aspect-video')}>
                  <Image src={v.thumbnail?.url ?? `https://i.ytimg.com/vi/${v.youtubeId}/hqdefault.jpg`} alt="" fill sizes={big ? '100vw' : '(min-width: 1024px) 50vw, 100vw'} className="card-img object-cover" />
                  <span className="absolute inset-0 bg-ink/15" />
                  <span className={cn('absolute inset-0 m-auto grid place-items-center rounded-full bg-paper text-ink transition-colors', big ? 'size-20 sm:size-24' : 'size-16')}><Play className={cn('ml-0.5 fill-current', big ? 'size-8' : 'size-6')} aria-hidden /></span>
                  {v.duration && <span className="absolute right-4 bottom-4 bg-ink/85 px-2 py-0.5 text-sm">{formatDuration(v.duration)}</span>}
                </span>
                <H className={cn('display mt-5', big ? 'h-lg' : 'h-md')}><span className="sr-only">{labels.play}: </span>{v.title}</H>
                {v.titleTa && <span lang="ta" className="block">{v.titleTa}</span>}
                {v.category && <span className="quiet mt-1 block">{v.category.name}</span>}
              </button>
            </li>
          );
        })}
      </ul>
      <D.Root open={!!active} onOpenChange={(o) => !o && setActive(null)}>
        <D.Portal>
          <D.Overlay className="fixed inset-0 z-50 bg-black/95" />
          <D.Content aria-describedby={undefined} className="site fixed inset-0 z-50 m-auto flex h-fit w-[min(94vw,80rem)] flex-col gap-4">
            <div className="flex items-center justify-between gap-4">
              <D.Title className="display h-md">{active?.title}</D.Title>
              <D.Close className="cursor-pointer p-2 hover:text-accent" aria-label={labels.close}><X /></D.Close>
            </div>
            {active && <iframe className="aspect-video w-full bg-black" src={`https://www.youtube-nocookie.com/embed/${active.youtubeId}?autoplay=1&rel=0`} title={active.title} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />}
          </D.Content>
        </D.Portal>
      </D.Root>
    </>
  );
}
