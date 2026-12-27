import { createHmac, timingSafeEqual } from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { enquiries } from '../repositories/enquiry.repository';
import { EnquiryService } from './enquiry.service';
import { EmailService } from './email.service';
import { publicOrigin } from './training.service';

/**
 * Company brochure behind a short form: the PDF is not a public file. A visitor leaves a name
 * and email (saved as a lead for the business desk) and gets a signed download link, valid for
 * 7 days, on screen and by email.
 */
const BROCHURE_FILE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../assets/brochure/ESSOR-brochure.pdf');
export const BROCHURE_DOWNLOAD_NAME = 'ESSOR-Compliance-Solutions-Brochure.pdf';
const LINK_DAYS = 7;
const SERVICE_TITLE = 'Company brochure download';

function secret(): string {
  const value = process.env.JWT_SECRET?.trim();
  if (!value) throw Object.assign(new Error('The brochure is not available right now.'), { status: 503 });
  return value;
}

const sign = (payload: string) => createHmac('sha256', secret()).update(`brochure:${payload}`).digest('base64url');

/** `<expiry>.<reference>.<signature>`: no personal details in the link. */
function makeToken(reference: string, days = LINK_DAYS): string {
  const exp = Math.floor(Date.now() / 1000) + days * 86_400;
  const payload = `${exp}.${reference}`;
  return `${payload}.${sign(payload)}`;
}

/** The lead reference inside a valid token, or null. */
export function brochureTokenReference(token: string): string | null {
  return isValidBrochureToken(token) ? token.split('.')[1] : null;
}

/** Notes the admin panel reads to show "PDF opened" and repeat requests on a brochure lead. */
export const BROCHURE_OPENED_NOTE = 'Opened the brochure link (PDF downloaded).';
const BROCHURE_NOTE_AUTHOR = { name: 'ESSOR Website', email: 'business@essorcompliance.com' };

/** Records the first time a lead opens their download link (later opens are not repeated). */
export async function recordBrochureOpened(reference: string): Promise<void> {
  const lead = await enquiries.findByReference(reference);
  if (!lead || lead.serviceTitle !== SERVICE_TITLE) return;
  if (lead.notes.some((n) => n.note === BROCHURE_OPENED_NOTE)) return;
  await EnquiryService.addBookingNote(reference, BROCHURE_OPENED_NOTE, BROCHURE_NOTE_AUTHOR);
}

/** True when the token is ours and not expired. */
export function isValidBrochureToken(token: string): boolean {
  const parts = (token || '').split('.');
  if (parts.length !== 3 || token.length > 200) return false;
  const [exp, reference, given] = parts;
  if (!/^\d{9,11}$/.test(exp) || !/^[A-Za-z0-9-]{3,40}$/.test(reference)) return false;
  if (Number(exp) * 1000 < Date.now()) return false;
  const expected = Buffer.from(sign(`${exp}.${reference}`));
  const actual = Buffer.from(given);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

export function brochureFile(): { path: string; size: number } | null {
  try {
    const stat = fs.statSync(BROCHURE_FILE);
    return stat.isFile() ? { path: BROCHURE_FILE, size: stat.size } : null;
  } catch {
    return null;
  }
}

const clean = (value: unknown, max: number) =>
  typeof value === 'string' ? value.replace(/[\r\n\t<>]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max) : '';

/** "ravi.kumar@x.com" -> "Ravi Kumar", for a greeting when only an email was given. */
function nameFromEmail(email: string): string {
  const local = email.split('@')[0].replace(/[0-9]+/g, ' ').replace(/[._+-]+/g, ' ').trim();
  const words = local.split(/\s+/).filter((w) => w.length > 1).slice(0, 3);
  return words.length ? words.map((w) => w[0].toUpperCase() + w.slice(1).toLowerCase()).join(' ') : 'there';
}

/** One brochure email per address every 2 minutes (pressing Send twice must not spam them). */
const lastSentTo = new Map<string, number>();
const RESEND_MS = 2 * 60_000;

export class BrochureService {
  /**
   * Email-only: the visitor gives an email address and the brochure link is sent there.
   * The link is not shown on screen, so every lead is a real, reachable inbox. Only when the
   * email could not be sent is the link returned, so the visitor is never left with nothing.
   */
  static async request(
    input: { name?: unknown; email?: unknown; phone?: unknown; company?: unknown; college?: unknown; visitorType?: unknown; consent?: unknown; source?: unknown },
    requestOrigin?: string
  ): Promise<{ emailed: boolean; alreadySent?: boolean; downloadUrl?: string; sizeMb: number }> {
    const email = clean(input.email, 254).toLowerCase();
    const givenName = clean(input.name, 80);
    const phone = clean(input.phone, 20).replace(/[^\d+\s-]/g, '');
    // "Business" (company name) or "Student" (college name). Older pages send neither.
    const isStudent = input.visitorType === 'STUDENT';
    const company = clean(isStudent ? input.college ?? input.company : input.company, 120);
    if (input.visitorType !== undefined && company.length < 2) {
      throw Object.assign(new Error(isStudent ? 'Please enter your college name.' : 'Please enter your company name.'), { status: 400 });
    }
    const orgLabel = isStudent ? 'College' : 'Company';
    const source = clean(input.source, 40) || 'home';

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) throw Object.assign(new Error('Please enter a valid email address.'), { status: 400 });
    if (phone && phone.replace(/\D/g, '').length < 7) throw Object.assign(new Error('Please enter a valid phone number, or leave it empty.'), { status: 400 });
    if (input.consent !== true) throw Object.assign(new Error('Please agree to receive the brochure by email.'), { status: 400 });
    const name = givenName.length >= 2 ? givenName : nameFromEmail(email);

    const file = brochureFile();
    if (!file) {
      console.error('[Brochure] PDF missing at', BROCHURE_FILE);
      throw Object.assign(new Error('The brochure is not available right now. Please try again later.'), { status: 503 });
    }
    const sizeMb = Math.round((file.size / 1_048_576) * 10) / 10;

    const last = lastSentTo.get(email);
    if (last && Date.now() - last < RESEND_MS) return { emailed: true, alreadySent: true, sizeMb };

    // One lead per email per day; asking again the same day only re-sends the email.
    const dayAgo = Date.now() - 86_400_000;
    const recent = (await enquiries.listByEmail(email)).find(
      (e) => e.serviceTitle === SERVICE_TITLE && new Date(e.createdAt).getTime() > dayAgo
    );
    let reference = recent?.referenceNumber;
    const isNew = !reference;
    if (!reference) {
      const created = await EnquiryService.createEnquiry({
        name,
        email,
        phone: phone || undefined,
        companyName: company || 'Not given',
        industry: isStudent ? 'Student' : 'Food Business',
        serviceTitle: SERVICE_TITLE,
        category: 'BUSINESS',
        preferredContactMethod: 'EMAIL',
        message: `Asked for the company brochure by email on the website (${source}).${isStudent ? ' Student.' : ''}${company ? ` ${orgLabel}: ${company}.` : ''}${phone ? ` Phone: ${phone}.` : ''}`,
        sourcePage: `/#brochure-${source}`,
        privacyAcknowledged: true,
        skipAutoEmail: true
      });
      reference = created.referenceNumber;
    } else {
      // Same person asked again today: keep one lead, but let the desk see it.
      await EnquiryService.addBookingNote(reference, `Asked for the brochure again (${source}).`, BROCHURE_NOTE_AUTHOR).catch(() => undefined);
    }

    const apiOrigin = (process.env.API_PUBLIC_URL?.trim() || publicOrigin(requestOrigin) || '').replace(/\/$/, '');
    const downloadUrl = `${apiOrigin}/api/v1/brochure/download?token=${encodeURIComponent(makeToken(reference))}`;

    // Awaited (the host may pause the app right after replying), with a time limit.
    const jobs: Promise<unknown>[] = [EmailService.sendBrochureEmail({ to: email, name: givenName.length >= 2 ? givenName : '', downloadUrl, days: LINK_DAYS })];
    if (isNew) jobs.push(EmailService.sendBrochureLeadNotice({ name, email, phone, company, isStudent, source, reference }));
    const outcome = await Promise.race([Promise.allSettled(jobs), new Promise<null>((resolve) => setTimeout(() => resolve(null), 15_000))]);
    const first = Array.isArray(outcome) ? outcome[0] : undefined;
    const emailed = first?.status === 'fulfilled' && (first.value as { status?: string })?.status === 'SENT';

    if (emailed) {
      lastSentTo.set(email, Date.now());
      if (lastSentTo.size > 5000) lastSentTo.clear();
      return { emailed: true, sizeMb };
    }
    console.error(`[Brochure] Could not email the brochure (${reference}); showing the link instead.`);
    return { emailed: false, downloadUrl, sizeMb };
  }
}
