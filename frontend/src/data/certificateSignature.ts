/**
 * Handwritten signature shown on certificates. It belongs to one person, so it is used only when
 * that person is the certificate's signatory; other signatories get a script-style name instead.
 */
import signatureImageUrl from '../assets/images/signature-prashu.png';

export const SIGNATURE_OWNER = 'Prashu';

export function hasDrawnSignature(signatoryName?: string): boolean {
  return (signatoryName || '').trim().replace(/\s+/g, ' ').toLowerCase() === SIGNATURE_OWNER.toLowerCase();
}

export default signatureImageUrl;
