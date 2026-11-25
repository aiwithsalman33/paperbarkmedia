import { PublicForm, type FormField } from '@/components/site/public-form';
import { PageHero } from '@/components/site/section';
import { getPage, getSettings, getT } from '@/lib/data';
import { pageMeta } from '@/lib/seo';
import { mapEmbed } from '@/lib/utils';

export const generateMetadata = () => pageMeta('contact');

export default async function ContactPage() {
  const [page, s, t] = await Promise.all([getPage('contact'), getSettings(), getT()]);
  const c = s.contact;
  const map = mapEmbed(c.map);
  const wa = String(c.whatsapp ?? '').replace(/\D/g, '');
  const fields: FormField[] = [
    { name: 'name', label: t('form.name'), required: true, autoComplete: 'name' },
    { name: 'email', label: t('form.email'), type: 'email', required: true, autoComplete: 'email' },
    { name: 'phone', label: t('form.phone'), type: 'tel', required: true, autoComplete: 'tel' },
    { name: 'company', label: t('form.company'), autoComplete: 'organization' },
    { name: 'enquiryType', label: t('form.enquiryType'), type: 'select', options: s.forms.enquiryTypes ?? [], required: true, wide: true },
    { name: 'message', label: t('form.message'), type: 'textarea', required: true },
  ];
  const details = [
    c.email && [t('contact.email'), <a key="e" className="textlink break-all" href={`mailto:${c.email}`}>{c.email}</a>],
    c.phone && [t('contact.phone'), <a key="p" className="textlink" href={`tel:${c.phone.replace(/[^+\d]/g, '')}`}>{c.phone}</a>],
    wa && [t('contact.whatsapp'), <a key="w" className="textlink" href={`https://wa.me/${wa}`} target="_blank" rel="noopener noreferrer">{c.whatsapp}</a>],
    c.address && [t('contact.address'), <span key="a" className="whitespace-pre-line">{c.address}</span>],
    c.hours && [t('contact.hours'), c.hours],
  ].filter(Boolean) as [string, React.ReactNode][];
  return (
    <>
      <PageHero eyebrow={page?.eyebrow} title={page?.title ?? ''} titleTa={page?.titleTa} intro={page?.intro} image={page?.hero} />
      <div className="wrap grid gap-x-20 gap-y-14 py-16 sm:py-24 lg:grid-cols-[1.5fr_1fr]">
        <PublicForm kind="contact" fields={fields} consent={s.forms.contactConsent ?? ''} success={s.forms.contactSuccess ?? ''} siteKey={process.env.TURNSTILE_SITE_KEY || ''} labels={{ submit: t('form.send'), sending: t('form.sending'), required: t('form.required'), fix: t('form.fix'), error: t('form.error'), limit: t('form.limit'), human: t('form.human'), choose: t('form.choose') }} />
        <dl className="space-y-7">{details.map(([k, v]) => <div key={k}><dt className="mb-1 text-muted">{k}</dt><dd className="text-xl">{v}</dd></div>)}</dl>
      </div>
      {map && <iframe src={map} title={t('contact.map')} loading="lazy" referrerPolicy="no-referrer-when-downgrade" className="h-[26rem] w-full border-t border-line" />}
    </>
  );
}
