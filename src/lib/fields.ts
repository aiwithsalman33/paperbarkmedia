import { z } from 'zod';
import { embedUrl, mapEmbed, safeHref, slugify, youtubeId } from './utils';

// One vocabulary of form fields. The admin renders them, the server validates with them.
export type FieldType =
  | 'text' | 'textarea' | 'richtext' | 'number' | 'date' | 'select' | 'boolean' | 'media' | 'slug' | 'link' | 'email'
  | 'relation' | 'relations' | 'repeater' | 'list' | 'platformLinks' | 'youtube' | 'embed' | 'map' | 'color' | 'duration' | 'trackingId';

export type Field = {
  name: string;
  label: string;
  type: FieldType;
  required?: boolean;
  help?: string;
  max?: number;
  options?: { value: string; label: string }[];
  /** For relation fields: which content type to choose from. */
  source?: string;
  /** For repeaters: the fields in each row. */
  fields?: Field[];
  itemLabel?: string;
  /** Slug fields: the field to build the slug from. */
  from?: string;
  group?: 'main' | 'side' | 'seo';
  default?: unknown;
};

export type Values = Record<string, unknown>;

const blank = (v: unknown) => (typeof v === 'string' ? v.trim() : v) === '' || v === undefined;
const optional = (s: z.ZodType) => z.preprocess((v) => (blank(v) ? null : v), s.nullable());

function base(f: Field): z.ZodType {
  const str = (max: number) => z.string().trim().max(f.max ?? max, `Keep this under ${f.max ?? max} characters.`);
  switch (f.type) {
    case 'textarea':
      return str(3000);
    case 'richtext':
      return str(100_000);
    case 'number':
      return z.coerce.number({ error: 'Enter a number.' }).int('Enter a whole number.').min(-1_000_000).max(2_000_000_000);
    case 'date':
      return z.coerce.date({ error: 'Choose a date.' });
    case 'duration':
      return z
        .union([z.string(), z.number()])
        .transform((v) => (typeof v === 'number' ? v : /^\d{1,3}:[0-5]\d$/.test(v) ? Number(v.split(':')[0]) * 60 + Number(v.split(':')[1]) : /^\d+$/.test(v) ? Number(v) : NaN))
        .refine((n) => Number.isFinite(n), 'Use minutes:seconds, for example 4:05.');
    case 'select':
      return z.enum(f.options!.map((o) => o.value) as [string, ...string[]], { error: 'Choose an option.' });
    case 'boolean':
      return z.coerce.boolean();
    case 'slug':
      return z.string().transform((s) => slugify(s)).refine((s) => s.length > 0, 'Add a web address.');
    case 'link':
      return str(1000).refine((s) => !!safeHref(s), 'Start with https:// or / (for a page on this site).');
    case 'email':
      return z.email('Enter a valid email address.');
    case 'youtube':
      return z.string().transform((s) => youtubeId(s) ?? '').refine((s) => !!s, 'Paste a YouTube link.');
    case 'embed':
      return str(1000).refine((s) => !!embedUrl(s), 'Paste a Spotify, Apple Music, SoundCloud or YouTube link.');
    case 'map':
      return str(2000)
        .transform((s) => s.match(/src="([^"]+)"/)?.[1] ?? s)
        .refine((s) => !!mapEmbed(s), 'In Google Maps choose Share, Embed a map, and paste that code here.');
    case 'color':
      return z.string().regex(/^#[0-9a-f]{6}$/i, 'Use a colour code like #F59A23.');
    case 'trackingId':
      return z.string().trim().regex(/^[A-Za-z0-9-]{4,30}$/, 'That does not look like a valid ID.');
    case 'relations':
      return z.array(z.string()).max(100);
    case 'list':
      return z.preprocess((v) => (typeof v === 'string' ? v.split('\n') : v), z.array(z.string()).transform((a) => a.map((s) => s.trim()).filter(Boolean)));
    case 'platformLinks':
      return z.record(z.string(), z.string()).transform((r) => Object.fromEntries(Object.entries(r).filter(([, v]) => /^https:\/\//i.test(v.trim())).map(([k, v]) => [k, v.trim()])));
    case 'repeater':
      return z.array(z.object({ ...shape(f.fields!), id: z.string().optional() })).max(200);
    default:
      return str(300);
  }
}

function shape(fields: Field[]) {
  return Object.fromEntries(
    fields.map((f) => {
      if (f.type === 'boolean') return [f.name, z.preprocess((v) => v ?? false, base(f))];
      if (['relations', 'list', 'repeater'].includes(f.type)) return [f.name, z.preprocess((v) => v ?? [], base(f))];
      if (f.type === 'platformLinks') return [f.name, z.preprocess((v) => v ?? {}, base(f))];
      if (!f.required) return [f.name, optional(base(f))];
      return [f.name, z.preprocess((v) => (blank(v) || v === null ? undefined : v), z.any().refine((v) => v !== undefined, `${f.label} is required.`)).pipe(base(f))];
    }),
  );
}

/** Validates a whole form. Error keys look like "title" or "tracks.2.title". */
export function validate(fields: Field[], input: unknown): { data: Values; errors: Record<string, string> } {
  const r = z.object(shape(fields)).safeParse(input ?? {});
  if (r.success) return { data: r.data as Values, errors: {} };
  const errors: Record<string, string> = {};
  for (const i of r.error.issues) errors[i.path.join('.')] ??= i.message;
  return { data: {}, errors };
}

/** Starting values for a new item. */
export function defaults(fields: Field[]): Values {
  return Object.fromEntries(
    fields.map((f) => [f.name, f.default ?? (f.type === 'boolean' ? false : ['relations', 'list', 'repeater'].includes(f.type) ? [] : f.type === 'platformLinks' ? {} : '')]),
  );
}
