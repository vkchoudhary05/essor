/**
 * Handwritten signature shown on certificates. It belongs to one person, so it is used only when
 * that person is the certificate's signatory; other signatories get a script-style name instead.
 */
import signatureImageUrl from '../assets/images/signature-pranshu.png';

export const SIGNATURE_OWNER = 'Pranshu';
/** Earlier misspelling, still accepted so certificates saved with it keep the signature. */
const OWNER_SPELLINGS = [SIGNATURE_OWNER, 'Prashu'].map((n) => n.toLowerCase());

export function hasDrawnSignature(signatoryName?: string): boolean {
  return OWNER_SPELLINGS.includes((signatoryName || '').trim().replace(/\s+/g, ' ').toLowerCase());
}

export default signatureImageUrl;
