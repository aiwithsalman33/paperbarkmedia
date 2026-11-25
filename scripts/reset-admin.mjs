// Locked out? Sets a new password for ADMIN_EMAIL from ADMIN_PASSWORD and signs out all its sessions.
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
if (!email || password.length < 12) {
  console.error('Set ADMIN_EMAIL and an ADMIN_PASSWORD of 12 or more characters.');
  process.exit(1);
}
const db = new pkg.PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });
const passwordHash = await bcrypt.hash(password, 12);
const user = await db.user.upsert({ where: { email }, create: { email, name: 'Admin', role: 'ADMIN', passwordHash }, update: { passwordHash, role: 'ADMIN', active: true } });
await db.session.deleteMany({ where: { userId: user.id } });
console.log('Password updated for', email);
await db.$disconnect();
