/**
 * Handwritten signature shown on certificates. It belongs to one person, so it is used only when
 * that person is the certificate's signatory; other signatories get a script-style name instead.
 */
import signatureImageUrl from '../assets/images/signature-vivek.png';

/** Head - Training Academy: signs every certificate. */
export const SIGNATURE_OWNER = 'Vivek';

/** Lead auditor, shown as "Trainer: Pranshu (Lead Auditor)" on the certificate verification page. */
export const CERTIFICATE_LEAD_AUDITOR = 'Pranshu';

export function hasDrawnSignature(signatoryName?: string): boolean {
  return (signatoryName || '').trim().replace(/\s+/g, ' ').toLowerCase() === SIGNATURE_OWNER.toLowerCase();
}

export default signatureImageUrl;
