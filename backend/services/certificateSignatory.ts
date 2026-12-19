import { Certificate } from '../types';

/**
 * The one authorised signatory printed on every ESSOR Academy certificate. It does NOT depend
 * on which admin clicks "issue". Override with CERTIFICATE_SIGNATORY_NAME / _TITLE if the
 * signatory ever changes (the frontend shows the handwritten signature only for Pranshu).
 */
export const DEFAULT_SIGNATORY_NAME = 'Pranshu';
export const DEFAULT_SIGNATORY_TITLE = 'Head - Training Academy';

export function officialSignatory(): { name: string; title: string } {
  return {
    name: process.env.CERTIFICATE_SIGNATORY_NAME?.trim() || DEFAULT_SIGNATORY_NAME,
    title: process.env.CERTIFICATE_SIGNATORY_TITLE?.trim() || DEFAULT_SIGNATORY_TITLE
  };
}

/**
 * Certificates issued before this fix carry the issuing admin's own name (e.g. a staff login)
 * with the academy title. Shown or downloaded, they get the official signatory instead.
 * Stored records are not changed.
 */
export function withOfficialSignatory<T extends Pick<Certificate, 'issuedByName' | 'issuedByRole'>>(cert: T): T {
  if (!cert) return cert;
  const official = officialSignatory();
  const academyTitle = !cert.issuedByRole || cert.issuedByRole === DEFAULT_SIGNATORY_TITLE || cert.issuedByRole === official.title;
  if (!academyTitle || cert.issuedByName === official.name) return cert;
  return { ...cert, issuedByName: official.name, issuedByRole: official.title };
}
