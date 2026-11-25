import { PublicForm, type FormField } from '@/components/site/public-form';
import { Blocks, PageHero } from '@/components/site/section';
import { getPage, getSettings, getT } from '@/lib/data';
import { cleanHtml } from '@/lib/sanitize';
import { pageMeta } from '@/lib/seo';

export const generateMetadata = () => pageMeta('submit');

export default async function SubmitPage() {
  const [page, s, t] = await Promise.all([getPage('submit'), getSettings(), getT()]);
  const fields: FormField[] = [
    { name: 'name', label: t('form.name'), required: true, autoComplete: 'name' },
    { name: 'artistName', label: t('form.artistName'), required: true },
    { name: 'email', label: t('form.email'), type: 'email', required: true, autoComplete: 'email' },
    { name: 'phone', label: t('form.phone'), type: 'tel', required: true, autoComplete: 'tel' },
    { name: 'genre', label: t('form.genre'), type: 'select', options: s.forms.genres ?? [], required: true },
    { name: 'language', label: t('form.language'), type: 'select', options: s.forms.languages ?? [], required: true },
    { name: 'trackLink', label: t('form.trackLink'), type: 'url', required: true, help: t('form.trackLinkHelp'), wide: true },
    { name: 'message', label: t('form.message'), type: 'textarea' },
  ];
  return (
    <>
      <PageHero eyebrow={page?.eyebrow} title={page?.title ?? ''} titleTa={page?.titleTa} intro={page?.intro} image={page?.hero} />
      <div className="light section"><div className="wrap"><Blocks title={page?.blocksTitle} blocks={page?.blocks} /></div></div>
      <div className="wrap grid gap-x-20 gap-y-14 py-16 sm:py-24 lg:grid-cols-[1fr_1.5fr]">
        <div>{page?.body && <div className="prose" dangerouslySetInnerHTML={{ __html: cleanHtml(page.body) }} />}</div>
        <PublicForm kind="track" fields={fields} consent={s.forms.trackConsent ?? ''} success={s.forms.trackSuccess ?? ''} siteKey={process.env.TURNSTILE_SITE_KEY || ''} labels={{ submit: t('form.submitTrack'), sending: t('form.sending'), required: t('form.required'), fix: t('form.fix'), error: t('form.error'), limit: t('form.limit'), human: t('form.human'), choose: t('form.choose') }} />
      </div>
    </>
  );
}
