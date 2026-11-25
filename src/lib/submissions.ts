import { z } from 'zod';

// Zod normally probes for eval(), which the site's security policy blocks.
z.config({ jitless: true });

// Shared by the browser forms and the API, so both check the same rules.
const text = (label: string, max: number, min = 1) => z.string({ error: `${label} is required.` }).trim().min(1, `${label} is required.`).min(min, `${label} is too short.`).max(max, `${label} is too long.`);
const consent = z.literal(true, { error: 'Please tick the box to continue.' });
const phone = text('Phone', 25).regex(/^[+()\d\s.-]{7,25}$/, 'Enter a valid phone number.');
const email = z.email('Enter a valid email address.').max(200);

export const contactSchema = z.object({
  name: text('Name', 100),
  email,
  phone,
  company: z.string().trim().max(120).optional().default(''),
  enquiryType: text('Enquiry type', 80),
  message: text('Message', 4000, 10),
  consent,
});

export const trackSchema = z.object({
  name: text('Name', 100),
  email,
  phone,
  artistName: text('Artist name', 120),
  genre: text('Genre', 60),
  language: text('Language', 60),
  trackLink: z.url({ protocol: /^https?$/, error: 'Enter a full link starting with https://' }).max(500),
  message: z.string().trim().max(4000).optional().default(''),
  consent,
});

export const newsletterSchema = z.object({ email, consent });

/** First error per field, for showing under inputs. */
export function fieldErrors(e: z.ZodError) {
  const out: Record<string, string> = {};
  for (const i of e.issues) out[i.path.join('.')] ??= i.message;
  return out;
}
