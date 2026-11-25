import 'server-only';
import NextAuth, { CredentialsSignin } from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import bcrypt from 'bcryptjs';
import { cache } from 'react';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import type { Role } from '@prisma/client';
import { db } from './db';
import { clearLimit, clientKey, hit } from './rate-limit';
import { COOKIE_NAME, secureCookies } from './auth-cookie';

const SESSION_HOURS = 12;
// Compared against when the email is unknown, so response time does not reveal which emails exist.
const DUMMY_HASH = '$2b$12$C6UzMDM.H6dfI/f/IKcEeO7ZkYjmJ0VnEo6tI1d0fVQyQ3y8v5n5K';

class Locked extends CredentialsSignin {
  code = 'locked';
}

/**
 * Auth.js cannot store password logins as database sessions, so the cookie is a signed
 * token that carries the id of a Session row. requireUser() checks that row on every
 * request, which gives the same result: access can be revoked instantly.
 */
export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,
  // A mistyped password is not a server error; keep it out of the logs.
  logger: { error: (e) => { if (e.name !== 'CredentialsSignin' && !(e instanceof CredentialsSignin)) console.error(e); } },
  session: { strategy: 'jwt', maxAge: SESSION_HOURS * 3600 },
  pages: { signIn: '/admin/login' },
  cookies: {
    sessionToken: { name: COOKIE_NAME, options: { httpOnly: true, sameSite: 'lax', path: '/', secure: secureCookies() } },
  },
  providers: [
    Credentials({
      credentials: { email: {}, password: {} },
      async authorize(raw) {
        const email = String(raw?.email ?? '').trim().toLowerCase().slice(0, 200);
        const password = String(raw?.password ?? '').slice(0, 200);
        if (!email || !password) return null;

        const ipKey = `login:ip:${clientKey(await headers())}`;
        const mailKey = `login:email:${email}`;
        const [ipOk, mailOk] = await Promise.all([hit(ipKey, 20, 900), hit(mailKey, 6, 900)]);
        if (!ipOk || !mailOk) throw new Locked();

        const user = await db.user.findUnique({ where: { email } });
        const ok = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
        if (!user || !user.active || !user.passwordHash || !ok) return null;

        await clearLimit(mailKey);
        await db.session.deleteMany({ where: { expiresAt: { lt: new Date() } } });
        const session = await db.session.create({ data: { userId: user.id, expiresAt: new Date(Date.now() + SESSION_HOURS * 3600_000) } });
        await db.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
        return { id: user.id, sid: session.id } as { id: string };
      },
    }),
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user) token.sid = (user as unknown as { sid: string }).sid;
      return token;
    },
    session({ session, token }) {
      (session as unknown as { sid?: unknown }).sid = token.sid;
      return session;
    },
  },
  events: {
    async signOut(message) {
      const sid = 'token' in message ? (message.token?.sid as string | undefined) : undefined;
      if (sid) await db.session.deleteMany({ where: { id: sid } });
    },
  },
});

export type CurrentUser = { id: string; name: string; email: string; role: Role; sid: string };

/** The signed-in user, verified against the database. Cached per request. */
export const getUser = cache(async (): Promise<CurrentUser | null> => {
  const s = (await auth()) as unknown as { sid?: string } | null;
  if (!s?.sid) return null;
  const row = await db.session.findUnique({ where: { id: s.sid }, include: { user: true } });
  if (!row || row.expiresAt < new Date() || !row.user.active) return null;
  const { id, name, email, role } = row.user;
  return { id, name, email, role, sid: row.id };
});

/** Use at the top of every admin page. */
export async function requireUser(role?: Role) {
  const user = await getUser();
  if (!user) redirect('/admin/login');
  if (role === 'ADMIN' && user.role !== 'ADMIN') redirect('/admin?denied=1');
  return user;
}

/** Use at the top of every server action and API route: throws instead of redirecting. */
export async function assertUser(role?: Role) {
  const user = await getUser();
  if (!user) throw new Error('Please sign in again.');
  if (role === 'ADMIN' && user.role !== 'ADMIN') throw new Error('Only an admin can do this.');
  return user;
}

export const hashPassword = (p: string) => bcrypt.hash(p, 12);
export const checkPassword = (p: string, hash: string) => bcrypt.compare(p, hash);
