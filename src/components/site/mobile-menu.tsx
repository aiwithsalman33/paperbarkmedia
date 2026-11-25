'use client';

import { useState } from 'react';
import Link from 'next/link';
import * as D from '@radix-ui/react-dialog';
import { Menu, X } from 'lucide-react';

type Item = { label: string; href: string; place: string };

export function MobileMenu({ items, labels }: { items: Item[]; labels: { menu: string; close: string; search: string } }) {
  const [open, setOpen] = useState(false);
  return (
    <D.Root open={open} onOpenChange={setOpen}>
      <D.Trigger className="-mr-2.5 cursor-pointer p-2.5 xl:hidden" aria-label={labels.menu}><Menu className="size-7" /></D.Trigger>
      <D.Portal>
        <D.Content aria-describedby={undefined} className="site fixed inset-0 z-50 flex flex-col overflow-y-auto bg-ink px-5 text-paper">
          <div className="flex h-20 shrink-0 items-center justify-end">
            <D.Title className="sr-only">{labels.menu}</D.Title>
            <D.Close className="-mr-2.5 cursor-pointer p-2.5" aria-label={labels.close}><X className="size-7" /></D.Close>
          </div>
          <nav className="mt-auto pb-10" aria-label={labels.menu}>
            <ul>
              {[...items, { label: labels.search, href: '/search', place: 'header' }].map((i) => (
                <li key={i.href + i.label} className="border-t border-line"><Link href={i.href} onClick={() => setOpen(false)} className={i.place === 'button' ? 'display block py-3.5 text-3xl text-accent' : 'display block py-3.5 text-3xl'}>{i.label}</Link></li>
              ))}
            </ul>
          </nav>
        </D.Content>
      </D.Portal>
    </D.Root>
  );
}
