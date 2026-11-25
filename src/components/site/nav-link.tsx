'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';

export function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  const path = usePathname();
  const on = path === href || (href !== '/' && path.startsWith(href + '/'));
  return <Link href={href} aria-current={on ? 'page' : undefined} className={cn('py-2 text-[15px] font-medium underline decoration-transparent decoration-1 underline-offset-8 hover:decoration-current', on && 'decoration-accent')}>{children}</Link>;
}
