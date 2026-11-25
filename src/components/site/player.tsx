'use client';

import { useState } from 'react';
import { Play } from 'lucide-react';

export function Player({ src, title, label }: { src: string; title: string; label: string }) {
  const [on, setOn] = useState(false);
  const video = src.includes('youtube');
  if (!on)
    return (
      <button type="button" className="btn btn-accent" onClick={() => setOn(true)}>
        <Play className="size-5 fill-current" aria-hidden /> {label}
      </button>
    );
  return <iframe src={src} title={title} className={video ? 'aspect-video w-full' : 'h-[352px] w-full'} allow="autoplay; encrypted-media; picture-in-picture; fullscreen; clipboard-write" referrerPolicy="strict-origin-when-cross-origin" />;
}
