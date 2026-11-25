import Image from 'next/image';
import Link from 'next/link';
import type { Settings, T } from '@/lib/data';
import { isExternal, safeHref } from '@/lib/utils';
import { Newsletter } from './newsletter';

const tel = (p: string) => `tel:${p.replace(/[^+\d]/g, '')}`;

export function Footer({ s, t }: { s: Settings; t: T }) {
  const items = (s.navigation.items ?? []) as { label: string; href: string; place: string }[];
  const explore = items.filter((i) => ['both', 'footer', 'button'].includes(i.place) && safeHref(i.href));
  const legal = items.filter((i) => i.place === 'legal' && safeHref(i.href));
  const social = ((s.social.links ?? []) as { network: string; url: string }[]).filter((l) => safeHref(l.url));
  const c = s.contact;
  const logo = s.media[s.general.logoId];
  const hasContact = c.email || c.phone || c.address;
  const L = ({ href, children }: { href: string; children: React.ReactNode }) =>
    isExternal(href) ? <a href={href} target="_blank" rel="noopener noreferrer" className="hover:text-accent">{children}<span className="sr-only"> ({t('common.external')})</span></a> : <Link href={href} className="hover:text-accent">{children}</Link>;
  return (
    <footer className="mt-auto border-t border-line bg-ink">
      <div className="wrap grid gap-x-16 gap-y-14 py-16 sm:py-24 sm:grid-cols-2 lg:flex lg:justify-between lg:*:w-full lg:*:max-w-72">
        <div>
          {logo ? <Image src={logo.url} alt={s.general.siteName} width={logo.width} height={logo.height} sizes="300px" className="h-16 w-auto" /> : <p className="display text-2xl">{s.general.siteName}</p>}
          {s.footer.text && <p className="quiet mt-7 max-w-xs text-lg">{s.footer.text}</p>}
        </div>
        <nav aria-label={t('footer.explore')}>
          <h2 className="quiet mb-5">{t('footer.explore')}</h2>
          <ul className="space-y-2.5 text-lg">{explore.map((i) => <li key={i.href}><L href={i.href}>{i.label}</L></li>)}</ul>
        </nav>
        {(hasContact || social.length > 0) && <div className="space-y-10">
          {hasContact && (
            <div>
              <h2 className="quiet mb-5">{t('footer.contact')}</h2>
              <ul className="space-y-2.5 text-lg">
                {c.email && <li><a className="break-all hover:text-accent" href={`mailto:${c.email}`}>{c.email}</a></li>}
                {c.phone && <li><a className="hover:text-accent" href={tel(c.phone)}>{c.phone}</a></li>}
                {c.address && <li className="whitespace-pre-line">{c.address}</li>}
              </ul>
            </div>
          )}
          {social.length > 0 && (
            <div>
              <h2 className="quiet mb-5">{t('footer.follow')}</h2>
              <ul className="space-y-2.5 text-lg">{social.map((l) => <li key={l.url + l.network}><L href={l.url}>{l.network}</L></li>)}</ul>
            </div>
          )}
        </div>}
        {s.footer.newsletter && (
          <div>
            <h2 className="display h-md mb-2">{t('newsletter.title')}</h2>
            <p className="quiet mb-6 text-lg">{t('newsletter.text')}</p>
            <Newsletter siteKey={process.env.TURNSTILE_SITE_KEY || ''} consent={s.forms.newsletterConsent ?? ''} labels={{ email: t('form.email'), button: t('newsletter.button'), success: t('newsletter.success'), error: t('form.error'), limit: t('form.limit'), human: t('form.human'), sending: t('form.sending') }} />
          </div>
        )}
      </div>
      <div className="wrap flex flex-wrap justify-between gap-x-8 gap-y-3 border-t border-line py-7 text-[15px] text-muted">
        <p>{String(s.footer.copyright ?? '').replace('{year}', String(new Date().getFullYear()))}</p>
        <ul className="flex gap-6">{legal.map((i) => <li key={i.href}><L href={i.href}>{i.label}</L></li>)}</ul>
      </div>
    </footer>
  );
}
