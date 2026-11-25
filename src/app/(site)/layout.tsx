import { draftMode } from 'next/headers';
import { MessageCircle } from 'lucide-react';
import { Analytics } from '@/components/site/analytics';
import { Footer } from '@/components/site/footer';
import { Header } from '@/components/site/header';
import { JsonLd } from '@/components/site/json-ld';
import { getSettings, getT } from '@/lib/data';
import { abs, imgUrl } from '@/lib/seo';

export const dynamic = 'force-dynamic';

const hex = (v: unknown) => (/^#[0-9a-f]{6}$/i.test(String(v)) ? String(v) : null);

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [s, t, draft] = await Promise.all([getSettings(), getT(), draftMode()]);
  const css = ['accent', 'ink', 'surface', 'raised', 'paper', 'muted'].map((k) => hex(s.brand[k]) && `--${k}:${hex(s.brand[k])}`).filter(Boolean).join(';');
  const brand = <style>{`:root{${css}}`}</style>;

  if (s.general.maintenance && !draft.isEnabled)
    return (
      <div className="site grid min-h-dvh place-items-center">
        {brand}
        <main className="wrap relative max-w-2xl text-center">
                    <h1 className="display h-xl relative">{s.general.maintenanceTitle || s.general.siteName}</h1>
          <p className="relative mt-6 text-lg text-muted">{s.general.maintenanceText}</p>
        </main>
      </div>
    );

  const wa = String(s.contact.whatsapp ?? '').replace(/\D/g, '');
  return (
    <div className="site flex min-h-dvh flex-col">
      {brand}
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:bg-accent focus:p-3 focus:font-bold focus:text-ink">{t('nav.skip')}</a>
      {draft.isEnabled && (
        <form action="/api/preview/exit" method="post" className="flex flex-wrap items-center justify-center gap-4 bg-paper px-4 py-2 text-sm font-semibold text-ink">
          {t('preview.notice')} <button className="cursor-pointer underline underline-offset-4">{t('preview.exit')}</button>
        </form>
      )}
      <Header s={s} t={t} />
      <main id="main" className="flex-1">{children}</main>
      <Footer s={s} t={t} />
      {wa && (
        <a href={`https://wa.me/${wa}${s.contact.whatsappText ? `?text=${encodeURIComponent(s.contact.whatsappText)}` : ''}`} target="_blank" rel="noopener noreferrer" aria-label={`${t('contact.chat')} (${t('common.external')})`} className="fixed right-5 bottom-5 z-30 grid size-14 place-items-center rounded-full bg-[#1a7f45] text-white shadow-xl transition-transform hover:scale-105">
          <MessageCircle className="size-7" aria-hidden />
        </a>
      )}
      <JsonLd
        data={{
          '@context': 'https://schema.org', '@type': 'Organization', '@id': abs('/#org'), name: s.general.siteName, url: abs('/'), logo: imgUrl(s.media[s.general.logoId]),
          ...(s.general.foundedYear && { foundingDate: String(s.general.foundedYear) }), ...(s.contact.address && { address: s.contact.address }),
          ...((s.contact.email || s.contact.phone) && { contactPoint: { '@type': 'ContactPoint', contactType: 'customer service', email: s.contact.email, telephone: s.contact.phone } }),
          sameAs: ((s.social.links ?? []) as { url: string }[]).map((l) => l.url),
        }}
      />
      <Analytics ga={s.analytics.gaId} pixel={s.analytics.pixelId} />
    </div>
  );
}
