'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Activity, Album, AudioLines, BadgeCheck, BarChart3, Building2, Film, FolderOpen, Handshake, Home, ImageIcon, Inbox, LayoutDashboard, LayoutTemplate, ListMusic, LogOut, Menu, MessageSquareQuote, Milestone, Newspaper, Settings, UserCog, Users, Video, X } from 'lucide-react';
import { logout } from '@/lib/actions/account';
import { RESOURCES } from '@/lib/resources';
import { cn } from '@/lib/utils';

const ICONS: Record<string, React.ElementType> = { releases: Album, tracks: ListMusic, artists: Users, platforms: AudioLines, videos: Video, 'video-categories': FolderOpen, services: Building2, team: BadgeCheck, milestones: Milestone, testimonials: MessageSquareQuote, partners: Handshake, stats: BarChart3, posts: Newspaper, pages: LayoutTemplate };

type Item = { href: string; label: string; icon: React.ElementType; badge?: number };

export function AdminShell({ user, unread, siteName, children }: { user: { name: string; role: string }; unread: number; siteName: string; children: React.ReactNode }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const admin = user.role === 'ADMIN';
  const groups: { title: string; items: Item[] }[] = [
    { title: '', items: [{ href: '/admin', label: 'Dashboard', icon: LayoutDashboard }, { href: '/admin/homepage', label: 'Homepage', icon: Home }, { href: '/admin/media', label: 'Media library', icon: ImageIcon }, ...(admin ? [{ href: '/admin/inbox/contact', label: 'Inbox', icon: Inbox, badge: unread }] : [])] },
    ...(['Music', 'Video', 'Company', 'Writing'] as const).map((g) => ({ title: g, items: RESOURCES.filter((r) => r.group === g).map((r) => ({ href: `/admin/c/${r.key}`, label: r.label, icon: ICONS[r.key] ?? Film })) })),
    { title: 'System', items: [...(admin ? [{ href: '/admin/settings/general', label: 'Settings', icon: Settings }, { href: '/admin/users', label: 'Users', icon: UserCog }, { href: '/admin/audit', label: 'Audit log', icon: Activity }] : []), { href: '/admin/account', label: 'My account', icon: BadgeCheck }] },
  ];
  const isActive = (href: string) => {
    if (href === '/admin') return path === '/admin';
    const base = href.startsWith('/admin/settings') ? '/admin/settings' : href.startsWith('/admin/inbox') ? '/admin/inbox' : href;
    return path === base || path.startsWith(base + '/');
  };

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[248px_1fr]">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:z-50 focus:bg-white focus:p-3">Skip to content</a>
      <div className="flex items-center justify-between bg-ink px-4 py-3 text-paper lg:hidden">
        <span className="font-bold">{siteName}</span>
        <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="admin-nav" aria-label={open ? 'Close menu' : 'Open menu'} className="cursor-pointer rounded-lg p-2">{open ? <X /> : <Menu />}</button>
      </div>
      <nav id="admin-nav" aria-label="Admin" className={cn('bg-ink text-paper lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:overflow-y-auto', open ? 'block' : 'hidden lg:flex')}>
        <div className="hidden px-5 pt-6 pb-4 text-lg font-bold lg:block">{siteName}</div>
        <div className="flex-1 px-3 pb-4">
          {groups.map((g) => (
            <div key={g.title} className="mb-3">
              {g.title && <p className="px-3 pt-2 pb-1 text-xs font-semibold text-muted">{g.title}</p>}
              <ul>
                {g.items.map((i) => (
                  <li key={i.href}>
                    <Link href={i.href} onClick={() => setOpen(false)} aria-current={isActive(i.href) ? 'page' : undefined} className={cn('flex items-center gap-3 rounded-lg px-3 py-2 text-sm hover:bg-white/10', isActive(i.href) && 'bg-accent font-bold text-ink hover:bg-accent')}>
                      <i.icon className="size-4" /> {i.label}
                      {!!i.badge && <span className="ml-auto rounded-full bg-paper px-2 text-xs font-bold text-ink">{i.badge}<span className="sr-only"> new</span></span>}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="border-t border-white/10 p-4 text-sm">
          <p className="font-semibold">{user.name}</p>
          <p className="mb-3 text-muted">{admin ? 'Admin' : 'Editor'}</p>
          <div className="flex gap-4">
            <a href="/" target="_blank" rel="noreferrer" className="underline underline-offset-4">View site</a>
            <form action={logout}><button className="flex cursor-pointer items-center gap-1.5 underline underline-offset-4"><LogOut className="size-4" /> Sign out</button></form>
          </div>
        </div>
      </nav>
      <main id="main" className="min-w-0 px-4 py-6 sm:px-8">{children}</main>
    </div>
  );
}
