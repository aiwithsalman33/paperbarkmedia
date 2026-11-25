import type { NextRequest } from 'next/server';
import { db } from '@/lib/db';
import { handleForm } from '@/lib/form-handler';
import { newsletterSchema } from '@/lib/submissions';

export const POST = (req: NextRequest) =>
  handleForm(
    req,
    'newsletter',
    newsletterSchema,
    async (d): Promise<{ id: string; isNew?: boolean }> => {
      const email = d.email.toLowerCase();
      // Signing up twice is fine and looks the same to the visitor.
      const existing = await db.newsletterSubscriber.findUnique({ where: { email }, select: { id: true } });
      if (existing) return { ...existing, isNew: false };
      return db.newsletterSubscriber.create({ data: { email, consent: d.consent }, select: { id: true } });
    },
    () => null,
  );
