import { NextResponse, type NextRequest } from 'next/server';
import { getToken } from 'next-auth/jwt';
import { COOKIE_NAME, secureCookies } from '@/lib/auth-cookie';
import { db } from '@/lib/db';

const OPEN = ['/admin/login', '/admin/forgot', '/admin/reset'];
const HOLDING_PAGE = '/maintenance';

const token = (req: NextRequest) => getToken({ req, secret: process.env.AUTH_SECRET, cookieName: COOKIE_NAME, salt: COOKIE_NAME, secureCookie: secureCookies() });

/** Read straight from the database, so switching maintenance mode on or off takes effect at once. */
async function inMaintenance() {
  try {
    const row = await db.siteSetting.findUnique({ where: { key: 'general' }, select: { value: true } });
    return (row?.value as { maintenance?: boolean } | null)?.maintenance === true;
  } catch {
    return false; // Database trouble is reported by the page itself.
  }
}

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const isAdmin = pathname === '/admin' || pathname.startsWith('/admin/');
  const isAdminApi = pathname.startsWith('/api/admin/');

  if (!isAdmin && !isAdminApi) {
    // Public pages: during maintenance nothing is built or sent except the holding page.
    const on = await inMaintenance();
    if (!on) return pathname === HOLDING_PAGE ? NextResponse.redirect(new URL('/', process.env.NEXTAUTH_URL ?? req.url)) : NextResponse.next();
    // Staff in Preview may look around. The page checks the preview cookie itself.
    if (req.cookies.has('__prerender_bypass') && (await token(req))) return NextResponse.next();
    return NextResponse.rewrite(new URL(HOLDING_PAGE, req.url), { status: 503, headers: { 'retry-after': '3600', 'cache-control': 'no-store' } });
  }

  // Admin: first gate only. No valid signed cookie, no admin. Every page, action and API
  // handler checks the database again (see requireUser / assertUser in lib/auth.ts).
  if (OPEN.includes(pathname) || (await token(req))) return NextResponse.next();
  if (isAdminApi) return NextResponse.json({ error: 'Please sign in.' }, { status: 401 });
  return NextResponse.redirect(new URL('/admin/login', process.env.NEXTAUTH_URL ?? req.url));
}

// Everything except build files, uploads, icons, sharing images, forms, sign-in and health checks.
export const config = { matcher: ['/admin/:path*', '/api/admin/:path*', '/((?!_next/|api/|uploads/|brand/|og/|robots\\.txt|sitemap\\.xml|favicon\\.ico).*)'] };
