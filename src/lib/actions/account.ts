'use server';

import { createHash, randomBytes } from 'node:crypto';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { AuthError } from 'next-auth';
import { z } from 'zod';
import { db } from '../db';
import { assertUser, checkPassword, hashPassword, signIn, signOut } from '../auth';
import { audit } from '../audit';
import { sendEmail, siteUrl } from '../email';
import { clientKey, hit } from '../rate-limit';

export type FormState = { error?: string; done?: string; link?: string } | null;

const password = z.string().min(12, 'Use at least 12 characters.').max(200, 'That is too long.');
const sha = (s: string) => createHash('sha256').update(s).digest('hex');

async function makeLink(userId: string, hours: number) {
  const token = randomBytes(32).toString('base64url');
  await db.authToken.deleteMany({ where: { userId, usedAt: null } });
  await db.authToken.create({ data: { userId, tokenHash: sha(token), expiresAt: new Date(Date.now() + hours * 3600_000) } });
  return `${siteUrl()}/admin/reset?token=${token}`;
}

export async function login(_: FormState, form: FormData): Promise<FormState> {
  try {
    await signIn('credentials', { email: form.get('email'), password: form.get('password'), redirect: false });
  } catch (e) {
    if (e instanceof AuthError) return { error: (e as { code?: string }).code === 'locked' ? 'Too many attempts. Please wait 15 minutes.' : 'That email and password do not match.' };
    throw e;
  }
  redirect('/admin');
}

export async function logout() {
  await signOut({ redirect: false });
  redirect('/admin/login');
}

export async function forgot(_: FormState, form: FormData): Promise<FormState> {
  const email = String(form.get('email') ?? '').trim().toLowerCase();
  // The reply is the same whether or not the account exists.
  const done = 'If that account exists, a reset link is on its way. No email? Ask an admin to create a link for you in Users.';
  if (!(await hit(`forgot:${clientKey(await headers())}`, 5, 3600))) return { error: 'Too many requests. Please try again in an hour.' };
  const user = await db.user.findUnique({ where: { email } });
  if (user?.active) {
    const url = await makeLink(user.id, 1);
    await sendEmail(user.email, 'Reset your password', [`Hello ${user.name},`, 'Use the link below to choose a new password. It works once and expires in one hour.'], { label: 'Choose a new password', url });
  }
  return { done };
}

export async function resetPassword(_: FormState, form: FormData): Promise<FormState> {
  if (!(await hit(`reset:${clientKey(await headers())}`, 10, 3600))) return { error: 'Too many attempts. Please try again in an hour.' };
  const p = password.safeParse(form.get('password'));
  if (!p.success) return { error: p.error.issues[0].message };
  if (p.data !== form.get('confirm')) return { error: 'The two passwords do not match.' };
  const tokenHash = sha(String(form.get('token') ?? ''));
  const passwordHash = await hashPassword(p.data);
  // Claim the token first, so one link can never be used twice.
  const claimed = await db.authToken.updateMany({ where: { tokenHash, usedAt: null, expiresAt: { gt: new Date() } }, data: { usedAt: new Date() } });
  if (claimed.count !== 1) return { error: 'This link has expired or was already used. Please ask for a new one.' };
  const t = await db.authToken.findUniqueOrThrow({ where: { tokenHash }, include: { user: true } });
  if (!t.user.active) return { error: 'This account is switched off.' };
  await db.user.update({ where: { id: t.userId }, data: { passwordHash } });
  await db.session.deleteMany({ where: { userId: t.userId } });
  await db.auditLog.create({ data: { userId: t.userId, userName: t.user.name, action: 'password', entity: 'Users', entityId: t.userId, label: t.user.name } });
  return { done: 'Your password is saved. You can sign in now.' };
}

export async function changePassword(_: FormState, form: FormData): Promise<FormState> {
  const me = await assertUser();
  if (!(await hit(`changepw:${me.id}`, 10, 900))) return { error: 'Too many attempts. Please wait 15 minutes.' };
  const row = await db.user.findUniqueOrThrow({ where: { id: me.id } });
  if (!row.passwordHash || !(await checkPassword(String(form.get('current') ?? ''), row.passwordHash))) return { error: 'Your current password is not right.' };
  const p = password.safeParse(form.get('password'));
  if (!p.success) return { error: p.error.issues[0].message };
  if (p.data !== form.get('confirm')) return { error: 'The two new passwords do not match.' };
  await db.user.update({ where: { id: me.id }, data: { passwordHash: await hashPassword(p.data) } });
  await db.session.deleteMany({ where: { userId: me.id, id: { not: me.sid } } });
  await audit(me, 'password', 'Users', me.id, me.name);
  return { done: 'Password changed. Other devices have been signed out.' };
}

// ---------- Users (admins only) ----------

export async function inviteUser(_: FormState, form: FormData): Promise<FormState> {
  const me = await assertUser('ADMIN');
  const v = z.object({ name: z.string().trim().min(1).max(80), email: z.email(), role: z.enum(['ADMIN', 'EDITOR']) }).safeParse({ name: form.get('name'), email: String(form.get('email') ?? '').trim().toLowerCase(), role: form.get('role') });
  if (!v.success) return { error: 'Enter a name and a valid email address.' };
  if (await db.user.findUnique({ where: { email: v.data.email } })) return { error: 'This email already has an account.' };
  const user = await db.user.create({ data: v.data });
  const link = await makeLink(user.id, 72);
  const sent = await sendEmail(user.email, 'You have been invited', [`Hello ${user.name},`, `${me.name} invited you to manage the website. This link works once and expires in 3 days.`], { label: 'Set your password', url: link });
  await audit(me, 'invite', 'Users', user.id, user.name);
  return { done: sent ? `Invitation emailed to ${user.email}.` : 'Account created. Email is not set up, so send them this link yourself:', link: sent ? undefined : link };
}

export async function createResetLink(id: string): Promise<FormState> {
  const me = await assertUser('ADMIN');
  const user = await db.user.findUniqueOrThrow({ where: { id } });
  const link = await makeLink(id, 24);
  await audit(me, 'reset link', 'Users', id, user.name);
  return { done: 'This link works once and expires in 24 hours:', link };
}

export async function updateUser(id: string, change: { role?: 'ADMIN' | 'EDITOR'; active?: boolean }): Promise<FormState> {
  const me = await assertUser('ADMIN');
  if (id === me.id) return { error: 'You cannot change your own access.' };
  const v = z.object({ role: z.enum(['ADMIN', 'EDITOR']).optional(), active: z.boolean().optional() }).safeParse(change);
  if (!v.success) return { error: 'That change is not allowed.' };
  const before = await db.user.findUniqueOrThrow({ where: { id } });
  const user = await db.user.update({ where: { id }, data: v.data });
  if (v.data.active === false || v.data.role) await db.session.deleteMany({ where: { userId: id } });
  await audit(me, 'update', 'Users', id, user.name, { role: before.role, active: before.active }, v.data);
  return { done: 'Saved.' };
}

export async function deleteUser(id: string): Promise<FormState> {
  const me = await assertUser('ADMIN');
  if (id === me.id) return { error: 'You cannot delete your own account.' };
  const user = await db.user.delete({ where: { id } });
  await audit(me, 'delete', 'Users', id, user.name);
  return { done: 'Deleted.' };
}
