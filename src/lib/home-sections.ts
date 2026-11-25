import type { Field } from './fields';

const heading: Field[] = [
  { name: 'eyebrow', label: 'Small heading', type: 'text' },
  { name: 'title', label: 'Heading', type: 'text' },
  { name: 'titleTa', label: 'Heading in Tamil', type: 'text' },
  { name: 'text', label: 'Text', type: 'textarea' },
];
const button = (n: string, label: string): Field[] => [
  { name: `${n}Label`, label: `${label} text`, type: 'text' },
  { name: `${n}Href`, label: `${label} link`, type: 'link' },
];
const count = (d: number): Field => ({ name: 'count', label: 'How many to show', type: 'number', default: d, required: true });

/** Every homepage block: what it is called and what staff can edit in it. */
export const SECTIONS: Record<string, { label: string; help: string; fields: Field[] }> = {
  HERO: {
    label: 'Hero slideshow', help: 'The first thing visitors see: the company first, then featured releases.',
    fields: [
      ...heading, ...button('primary', 'Main button'), ...button('secondary', 'Second button'),
      { name: 'showRelease', label: 'Add featured releases to the slideshow', type: 'boolean', default: true },
      { name: 'imageId', label: 'Background image', type: 'media' },
      { name: 'videoUrl', label: 'Background video link (.mp4)', type: 'link', help: 'Optional. Plays silently behind the text on larger screens.' },
    ],
  },
  RELEASES: { label: 'Latest releases', help: 'Newest published releases.', fields: [...heading, count(10), ...button('primary', 'Button')] },
  PLATFORMS: { label: 'Streaming platforms', help: 'Uses the Streaming platforms list.', fields: heading },
  VIDEOS: { label: 'Featured videos', help: 'Videos marked "Show on homepage".', fields: [...heading, count(3), ...button('primary', 'Button')] },
  STATS: { label: 'Company statement and numbers', help: 'A short statement above the Stats list.', fields: heading },
  CTA: { label: 'Call to action', help: 'For example: Submit your music.', fields: [...heading, ...button('primary', 'Button'), { name: 'imageId', label: 'Image', type: 'media' }] },
  SERVICES: { label: 'Services', help: 'Uses the Services list.', fields: [...heading, count(4), ...button('primary', 'Button')] },
  ARTISTS: { label: 'Artists', help: 'Featured artists first.', fields: [...heading, count(8), ...button('primary', 'Button')] },
  TESTIMONIALS: { label: 'Testimonials', help: 'Uses the Testimonials list.', fields: heading },
  PARTNERS: { label: 'Partner logos', help: 'Uses the Partners list.', fields: heading },
  NEWS: { label: 'Latest news', help: 'Newest published posts.', fields: [...heading, count(3), ...button('primary', 'Button')] },
  TEXT: { label: 'Text block', help: 'Free text.', fields: [...heading, { name: 'body', label: 'Body', type: 'richtext' }] },
};
