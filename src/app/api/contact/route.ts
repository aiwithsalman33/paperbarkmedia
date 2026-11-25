import type { NextRequest } from 'next/server';
import { db } from '@/lib/db';
import { handleForm } from '@/lib/form-handler';
import { contactSchema } from '@/lib/submissions';

export const POST = (req: NextRequest) =>
  handleForm(
    req,
    'contact',
    contactSchema,
    (d) => db.contactSubmission.create({ data: d, select: { id: true } }),
    (d) => ({ subject: `New enquiry: ${d.enquiryType} from ${d.name}`, lines: [`${d.name} (${d.email}, ${d.phone})`, d.company, d.message].filter(Boolean) }),
  );
