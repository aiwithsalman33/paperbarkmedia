import Image from 'next/image';
import Link from 'next/link';
import { Search } from 'lucide-react';
import type { Settings, T } from '@/lib/data';
import { safeHref } from '@/lib/utils';
import { HeaderBar } from './header-bar';
import { MobileMenu } from './mobile-menu';
import { NavLink } from './nav-link';

export function Header({ s, t }: { s: Settings; t: T }) {
  const items = ((s.navigation.items ?? []) as { label: string; href: string; place: string }[]).filter((i) => ['both', 'header', 'button'].includes(i.place) && safeHref(i.href));
  const logo = s.media[s.general.logoId];
  return (
    <>
      {s.general.notice && <p className="relative z-30 bg-raised px-4 py-2 text-center text-sm">{s.general.notice}</p>}
      <HeaderBar>
        <div className="wrap flex h-20 items-center gap-6">
          <Link href="/" className="mr-auto shrink-0" aria-label={`${s.general.siteName}: ${t('nav.home')}`}>
            {logo ? <Image src={logo.url} alt="" width={logo.width} height={logo.height} sizes="220px" className="h-11 w-auto sm:h-12" loading="eager" /> : <span className="display text-xl">{s.general.siteName}</span>}
          </Link>
          <nav aria-label={t('nav.menu')} className="hidden xl:block">
            <ul className="flex items-center gap-8">
              {items.filter((i) => i.place !== 'button').map((i) => <li key={i.href}><NavLink href={i.href}>{i.label}</NavLink></li>)}
            </ul>
          </nav>
          <Link href="/search" className="hidden p-2.5 hover:text-accent xl:block" aria-label={t('nav.search')}><Search className="size-5" /></Link>
          {items.filter((i) => i.place === 'button').map((i) => <Link key={i.href} href={i.href} className="btn btn-line hidden min-h-11 px-5 text-[15px] sm:inline-flex">{i.label}</Link>)}
          <MobileMenu items={items} labels={{ menu: t('nav.menu'), close: t('nav.close'), search: t('nav.search') }} />
        </div>
      </HeaderBar>
    </>
  );
}
