'use client';

import { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';

/** Clear over the opening photograph, solid once you scroll. */
export function HeaderBar({ children }: { children: React.ReactNode }) {
  const [solid, setSolid] = useState(false);
  useEffect(() => {
    const f = () => setSolid(scrollY > 60);
    f();
    addEventListener('scroll', f, { passive: true });
    return () => removeEventListener('scroll', f);
  }, []);
  return <header className={cn('sticky top-0 z-40 -mb-20 transition-colors duration-300', solid ? 'bg-ink' : 'bg-transparent')}>{children}</header>;
}
