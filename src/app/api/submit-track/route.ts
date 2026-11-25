import type { NextRequest } from 'next/server';
import { db } from '@/lib/db';
import { handleForm } from '@/lib/form-handler';
import { trackSchema } from '@/lib/submissions';

export const POST = (req: NextRequest) =>
  handleForm(
    req,
    'track',
    trackSchema,
    (d) => db.trackSubmission.create({ data: d, select: { id: true } }),
    (d) => ({ subject: `New track: ${d.artistName}`, lines: [`${d.name} (${d.email}, ${d.phone})`, `${d.genre}, ${d.language}`, d.trackLink, d.message].filter(Boolean) }),
  );
