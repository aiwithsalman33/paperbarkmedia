import { describe, expect, it } from 'vitest';
import { defaults, validate } from '@/lib/fields';
import { RESOURCES } from '@/lib/resources';
import { SECTIONS } from '@/lib/home-sections';
import { SETTINGS } from '@/lib/settings';
import { cleanHtml } from '@/lib/sanitize';
import { contactSchema, trackSchema } from '@/lib/submissions';
import { csvCell, embedUrl, mapEmbed, safeHref, slugify, youtubeId } from '@/lib/utils';

describe('links', () => {
  it('allows only safe targets', () => {
    expect(safeHref('javascript:alert(1)')).toBe('');
    expect(safeHref('//evil.com')).toBe('');
    expect(safeHref('data:text/html,x')).toBe('');
    expect(safeHref('/contact')).toBe('/contact');
  });
  it('embeds only known players', () => {
    expect(embedUrl('https://evil.com/x')).toBeNull();
    expect(embedUrl('https://open.spotify.com/album/1')).toBe('https://open.spotify.com/embed/album/1');
    expect(embedUrl('https://youtu.be/aqz-KE-bpKQ')).toBe('https://www.youtube-nocookie.com/embed/aqz-KE-bpKQ');
    expect(mapEmbed('https://evil.com/maps/embed?x')).toBeNull();
  });
  it('reads YouTube ids', () => {
    expect(youtubeId('https://www.youtube.com/watch?v=aqz-KE-bpKQ&t=1')).toBe('aqz-KE-bpKQ');
    expect(youtubeId('https://example.com')).toBeNull();
  });
});

describe('text', () => {
  it('keeps Tamil letters and vowel signs in slugs', () => expect(slugify('மழை நிலவு 2')).toBe('மழை-நிலவு-2'));
  it('blocks spreadsheet formulas', () => expect(csvCell('=1+1')).toBe(`"'=1+1"`));
  it('cleans hostile HTML', () => {
    const out = cleanHtml('<p onclick="x()">Hi<script>x</script><a href="javascript:x">a</a><img src="https://evil.com/x.png"><iframe src="//x"></iframe></p>');
    expect(out).not.toMatch(/script|onclick|evil|iframe/);
    expect(out).toContain('Hi');
  });
});

describe('content rules', () => {
  const release = RESOURCES.find((r) => r.key === 'releases')!;
  it('requires the essentials', () => expect(Object.keys(validate(release.fields, defaults(release.fields)).errors)).toEqual(expect.arrayContaining(['title', 'slug', 'coverId', 'genre', 'releaseDate'])));
  it('accepts a full release and converts track lengths', () => {
    const r = validate(release.fields, { ...defaults(release.fields), title: 'A', slug: 'A b', coverId: 'x', genre: 'Pop', releaseDate: '2026-01-02', tracks: [{ title: 'T', duration: '4:05' }], links: { spotify: 'https://s', bad: 'javascript:x' } });
    expect(r.errors).toEqual({});
    expect(r.data.slug).toBe('a-b');
    expect((r.data.tracks as { duration: number }[])[0].duration).toBe(245);
    expect(r.data.links).toEqual({ spotify: 'https://s' });
  });
  it('drops fields that are not in the form', () => expect(validate(SETTINGS.general.fields, { siteName: 'x', role: 'ADMIN' }).data).not.toHaveProperty('role'));
  it('every settings group and section has usable defaults', () => {
    for (const d of [...Object.values(SETTINGS), ...Object.values(SECTIONS)]) {
      const filled = Object.fromEntries(d.fields.map((f) => [f.name, f.required && !f.default ? 'x' : (defaults([f])[f.name] as unknown)]));
      expect(validate(d.fields, filled).errors, d.label).toEqual({});
    }
  });
});

describe('public forms', () => {
  const ok = { name: 'A', email: 'a@b.co', phone: '+91 98765 43210', enquiryType: 'Other', message: 'Hello there', consent: true };
  it('needs consent and valid contact details', () => {
    expect(contactSchema.safeParse(ok).success).toBe(true);
    expect(contactSchema.safeParse({ ...ok, consent: false }).success).toBe(false);
    expect(contactSchema.safeParse({ ...ok, phone: 'abc' }).success).toBe(false);
  });
  it('accepts web links only', () => {
    const t = { name: 'A', email: 'a@b.co', phone: '9876543210', artistName: 'B', genre: 'Folk', language: 'Tamil', trackLink: 'https://x.co/y', consent: true };
    expect(trackSchema.safeParse(t).success).toBe(true);
    expect(trackSchema.safeParse({ ...t, trackLink: 'javascript:alert(1)' }).success).toBe(false);
  });
});
