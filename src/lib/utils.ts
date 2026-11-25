import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs));

/** URL-safe slug. Keeps Tamil and other Unicode letters and their vowel marks. */
export function slugify(text: string) {
  return text
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 90);
}

export const formatDate = (d: string | Date, opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long', year: 'numeric' }) =>
  new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', ...opts }).format(new Date(d));

export const formatDateTime = (d: string | Date) =>
  formatDate(d, { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });

export const formatDuration = (s?: number | null) => (s ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : '');

/** Accepts a YouTube URL or a bare id and returns the 11-character id. */
export function youtubeId(input: string) {
  const s = input.trim();
  if (/^[\w-]{11}$/.test(s)) return s;
  const m = s.match(/(?:youtu\.be\/|v=|\/embed\/|\/shorts\/|\/live\/)([\w-]{11})/);
  return m?.[1] ?? null;
}

const EMBED_HOSTS = ['open.spotify.com', 'embed.music.apple.com', 'w.soundcloud.com', 'www.youtube-nocookie.com', 'www.youtube.com', 'music.amazon.in', 'www.jiosaavn.com'];

/** Turns a normal share link into an embeddable player link; null if the host is not allowed. */
export function embedUrl(input?: string | null) {
  if (!input) return null;
  try {
    const u = new URL(input);
    if (u.protocol !== 'https:') return null;
    const yt = /(^|\.)(youtube\.com|youtu\.be|youtube-nocookie\.com)$/.test(u.hostname) && youtubeId(input);
    if (yt) return `https://www.youtube-nocookie.com/embed/${yt}`;
    if (u.hostname === 'open.spotify.com' && !u.pathname.startsWith('/embed')) u.pathname = '/embed' + u.pathname;
    if (u.hostname === 'music.apple.com') u.hostname = 'embed.music.apple.com';
    return EMBED_HOSTS.includes(u.hostname) ? u.toString() : null;
  } catch {
    return null;
  }
}

/** Only plain web links, site paths, email, phone and WhatsApp are allowed as link targets. */
export function safeHref(href?: string | null) {
  const h = (href ?? '').trim();
  if (/^(https?:\/\/|mailto:|tel:|#)/i.test(h)) return h;
  if (h.startsWith('/') && !h.startsWith('//')) return h;
  return '';
}

export const isExternal = (href: string) => /^https?:\/\//i.test(href);

export const mapEmbed = (url?: string | null) => (url && /^https:\/\/(www\.)?google\.com\/maps\/embed\?/.test(url) ? url : null);

export const stripHtml = (html?: string | null) => (html ?? '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();

/** CSV cell that spreadsheet programs will not run as a formula. */
export function csvCell(v: unknown) {
  let s = v instanceof Date ? v.toISOString() : String(v ?? '');
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return `"${s.replace(/"/g, '""')}"`;
}
