import type { Field } from './fields';
import { LABELS } from './labels.mjs';
import { NETWORKS } from './resources';

const color = (name: string, label: string, d: string): Field => ({ name, label, type: 'color', required: true, default: d });

/** Settings screens. Each group is one row in SiteSetting. */
export const SETTINGS: Record<string, { label: string; help: string; fields: Field[] }> = {
  general: {
    label: 'General', help: 'Name, logo and site status.',
    fields: [
      { name: 'siteName', label: 'Site name', type: 'text', required: true },
      { name: 'tagline', label: 'Tagline', type: 'text' },
      { name: 'foundedYear', label: 'Founded (year)', type: 'number' },
      { name: 'logoId', label: 'Logo', type: 'media', help: 'A wide logo with a transparent background works best.' },
      { name: 'faviconId', label: 'Browser icon', type: 'media', help: 'Square, at least 180 pixels.' },
      { name: 'notice', label: 'Notice bar', type: 'text', help: 'A thin bar above the menu. Leave empty to hide it.' },
      { name: 'maintenance', label: 'Maintenance mode', type: 'boolean', help: 'Visitors see only a holding message. Signed-in staff can still look around with Preview.' },
      { name: 'maintenanceTitle', label: 'Maintenance heading', type: 'text' },
      { name: 'maintenanceText', label: 'Maintenance message', type: 'textarea' },
    ],
  },
  brand: {
    label: 'Brand colours', help: 'Keep text light and backgrounds dark so everything stays readable.',
    fields: [color('accent', 'Accent', '#F59A23'), color('ink', 'Background', '#05070D'), color('surface', 'Cards', '#10131C'), color('raised', 'Menus and fields', '#181C27'), color('paper', 'Main text', '#F6EADC'), color('muted', 'Secondary text', '#B9AE9F')],
  },
  contact: {
    label: 'Contact details', help: 'Shown on the Contact page and in the footer.',
    fields: [
      { name: 'email', label: 'Email', type: 'email' }, { name: 'phone', label: 'Phone', type: 'text' },
      { name: 'whatsapp', label: 'WhatsApp number', type: 'text', help: 'With country code, for example +91 98765 43210. Leave empty to hide the button.' },
      { name: 'whatsappText', label: 'WhatsApp opening message', type: 'text' },
      { name: 'address', label: 'Address', type: 'textarea' }, { name: 'hours', label: 'Opening hours', type: 'text' },
      { name: 'map', label: 'Google Map', type: 'map', help: 'In Google Maps choose Share, Embed a map, then paste the code.' },
    ],
  },
  social: {
    label: 'Social links', help: 'Shown in the footer.',
    fields: [{ name: 'links', label: 'Links', type: 'repeater', itemLabel: 'link', fields: [{ name: 'network', label: 'Network', type: 'select', options: NETWORKS, required: true, default: 'YouTube' }, { name: 'url', label: 'Link', type: 'link', required: true }] }],
  },
  navigation: {
    label: 'Menus', help: 'One list for the header and the footer, so links can never disagree.',
    fields: [
      {
        name: 'items', label: 'Menu items', type: 'repeater', itemLabel: 'item',
        fields: [
          { name: 'label', label: 'Text', type: 'text', required: true }, { name: 'href', label: 'Link', type: 'link', required: true },
          { name: 'place', label: 'Show in', type: 'select', required: true, default: 'both', options: [{ value: 'both', label: 'Header and footer' }, { value: 'header', label: 'Header' }, { value: 'footer', label: 'Footer' }, { value: 'legal', label: 'Bottom line' }, { value: 'button', label: 'Header button' }] },
        ],
      },
    ],
  },
  footer: { label: 'Footer', help: 'Text at the bottom of every page.', fields: [{ name: 'text', label: 'Footer text', type: 'textarea' }, { name: 'copyright', label: 'Copyright line', type: 'text', help: '{year} becomes the current year.' }, { name: 'newsletter', label: 'Show newsletter sign-up', type: 'boolean' }] },
  forms: {
    label: 'Forms', help: 'Choices and messages on the public forms.',
    fields: [
      { name: 'enquiryTypes', label: 'Enquiry types', type: 'list', help: 'One per line.' }, { name: 'genres', label: 'Genres', type: 'list', help: 'One per line.' }, { name: 'languages', label: 'Languages', type: 'list', help: 'One per line.' },
      { name: 'contactConsent', label: 'Contact consent text', type: 'textarea', required: true }, { name: 'contactSuccess', label: 'Contact thank-you message', type: 'text', required: true },
      { name: 'trackConsent', label: 'Track consent text', type: 'textarea', required: true }, { name: 'trackSuccess', label: 'Track thank-you message', type: 'text', required: true },
      { name: 'newsletterConsent', label: 'Newsletter consent text', type: 'textarea', required: true },
    ],
  },
  seo: { label: 'SEO', help: 'Used when a page has no details of its own.', fields: [{ name: 'description', label: 'Default description', type: 'textarea', max: 200 }, { name: 'ogImageId', label: 'Default sharing image', type: 'media' }, { name: 'noindex', label: 'Hide the whole site from search engines', type: 'boolean', help: 'Turn this off when you launch.' }] },
  analytics: { label: 'Analytics', help: 'Leave empty to load no tracking.', fields: [{ name: 'gaId', label: 'Google Analytics ID', type: 'trackingId', help: 'Looks like G-XXXXXXXXXX' }, { name: 'pixelId', label: 'Meta Pixel ID', type: 'trackingId' }] },
  labels: { label: 'Wording', help: 'Every button, label and message on the public site.', fields: Object.entries(LABELS).map(([name, d]) => ({ name, label: name, type: 'text' as const, default: d })) },
};
