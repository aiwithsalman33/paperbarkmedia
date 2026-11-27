// Locked out? Sets the password of ADMIN_EMAIL to ADMIN_PASSWORD (creating that admin if it does not exist),
// switches the account on, signs out its old sessions and clears sign-in lockouts.
// Runs by itself on start when ADMIN_RESET_PASSWORD=true, or by hand: node scripts/reset-admin.mjs
import pkg from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import bcrypt from 'bcryptjs';

try {
  process.loadEnvFile('.env');
} catch {
  /* use real environment variables */
}
const email = (process.env.ADMIN_EMAIL ?? '').trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD ?? '';
if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || password.length < 12) {
  console.error(`[reset-admin] Not changed: ADMIN_EMAIL must be an email address and ADMIN_PASSWORD needs 12 or more characters (it has ${password.length}).`);
  process.exit(1);
}
const db = new pkg.PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });
const passwordHash = await bcrypt.hash(password, 12);
const user = await db.user.upsert({ where: { email }, create: { email, name: 'Admin', role: 'ADMIN', passwordHash }, update: { passwordHash, role: 'ADMIN', active: true } });
await db.session.deleteMany({ where: { userId: user.id } });
await db.rateLimit.deleteMany({ where: { key: { startsWith: 'login:' } } });
console.log(`[reset-admin] ${email} can now sign in with the ADMIN_PASSWORD from the settings.`);
await db.$disconnect();
