import { Enquiry } from '../types';

/**
 * Brochure requests are saved as enquiries by the server (backend/services/brochure.service.ts).
 * These helpers pick them out and read the extra details the server records as notes.
 */
export const BROCHURE_SERVICE_TITLE = 'Company brochure download';
/** Must match BROCHURE_OPENED_NOTE in backend/services/brochure.service.ts. */
const OPENED_NOTE = 'Opened the brochure link (PDF downloaded).';
const REPEAT_NOTE_PREFIX = 'Asked for the brochure again';

export const isBrochureLead = (e: Enquiry) => e.serviceTitle === BROCHURE_SERVICE_TITLE;

/** Where on the website they asked, from sourcePage "/#brochure-<source>". */
export function brochureSource(e: Enquiry): string {
  const source = e.sourcePage?.match(/brochure-(.+)$/)?.[1] || '';
  if (source === 'first-visit-popup') return 'Pop-up';
  if (source === 'home-section') return 'Home page section';
  if (source === 'diagnostic-test') return 'Test';
  return source ? source.replace(/-/g, ' ') : 'Website';
}

export function brochureOpenedAt(e: Enquiry): string | null {
  return e.notes?.find((n) => n.note === OPENED_NOTE)?.createdAt || null;
}

export function brochureRepeatCount(e: Enquiry): number {
  return e.notes?.filter((n) => n.note.startsWith(REPEAT_NOTE_PREFIX)).length || 0;
}

/** Phone and company are only in the message when the visitor gave them. */
export function brochurePhone(e: Enquiry): string {
  return e.phone || '';
}

/** Student (asked with a college name) or business (company name). */
export function brochureIsStudent(e: Enquiry): boolean {
  return e.industry === 'Student' || / Student\./.test(e.message || '');
}

export function brochureCompany(e: Enquiry): string {
  return e.companyName && e.companyName !== 'Not given' ? e.companyName : '';
}
