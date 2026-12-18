import { timingSafeEqual } from 'crypto';
import { records } from '../repositories/mysql-record.repository';
import { AuditLogService } from './auditLog.service';
import { assertOrganizationAccess, isCrossTenant } from '../middlewares/authorization.middleware';
import { Certificate, Organization, User } from '../types';
import { withOfficialSignatory } from './certificateSignatory';

/** Minimum characters for the public name/organization search, to prevent listing everyone. */
const MIN_PUBLIC_SEARCH_LENGTH = 3;

/**
 * Certificate fields that may be shown to anonymous visitors.
 * Excludes the participant's email, internal IDs and the full verification token
 * (the printed certificate only carries its first 16 characters).
 */
export type PublicCertificate = Omit<Certificate, 'participantEmail' | 'participantId' | 'sessionId' | 'courseId' | 'pdfStorageKey'>;

/** What the private download link returns: enough to draw the PDF, without email or account ids. */
/** Private download link for the certificate email: the verify page plus the certificate's key. */
export function certificateDownloadUrl(baseUrl: string, certificateNumber: string, verificationToken: string): string {
  const base = baseUrl.replace(/\/+$/, '');
  return `${base}/verify-certificate?cert=${encodeURIComponent(certificateNumber)}&key=${encodeURIComponent(verificationToken)}`;
}

export type DownloadableCertificate = Omit<Certificate, 'participantEmail' | 'participantId' | 'pdfStorageKey'>;

function toPublicCertificate(cert: Certificate): PublicCertificate {
  const c = withOfficialSignatory(cert);
  const { participantEmail: _e, participantId: _p, sessionId: _s, courseId: _c, pdfStorageKey: _k, ...rest } = c;
  return { ...rest, verificationToken: (c.verificationToken || '').slice(0, 16) };
}

export class CertificateService {
  static async getAllCertificates(actor?: User): Promise<Certificate[]> {
    // Every certificate is shown with the academy's official signatory (see certificateSignatory.ts).
    return (await this.getAllCertificatesRaw(actor)).map(withOfficialSignatory);
  }

  private static async getAllCertificatesRaw(actor?: User): Promise<Certificate[]> {
    if (!actor) return [];
    const ownEmail = actor.email.toLowerCase();

    if (actor.role === 'PARTICIPANT') {
      // A student's certificates: everything issued to their email, plus anything linked to
      // their account id (e.g. issued before they changed the email on their profile).
      const [byEmail, byId] = await Promise.all([
        records.certificates.findByField('participantEmail', ownEmail, 500),
        actor.id ? records.certificates.findByField('participantId', actor.id, 500) : Promise.resolve([]),
      ]);
      const merged = new Map<string, Certificate>();
      for (const cert of [...byEmail, ...byId] as Certificate[]) merged.set(cert.id || cert.certificateNumber, cert);
      return [...merged.values()].sort(
        (a, b) => new Date(b.issueDate || 0).getTime() - new Date(a.issueDate || 0).getTime()
      );
    }

    const all = (await records.certificates.list()) as Certificate[];

    if (actor.organizationId) {
      const org = (await records.organizations.find(actor.organizationId)) as Organization | undefined;
      const orgNameLower = org?.legalName?.toLowerCase();
      return all.filter(
        (c) =>
          (orgNameLower && c.organizationName?.toLowerCase() === orgNameLower) ||
          c.organizationName === actor.organizationId ||
          c.participantEmail.toLowerCase() === ownEmail
      );
    }

    if (isCrossTenant(actor)) return all;

    // Client users without an organization only see certificates issued to themselves.
    return all.filter((c) => c.participantEmail.toLowerCase() === ownEmail);
  }

  static async searchPublicCertificates(query: string): Promise<Array<{
    id: string;
    certificateNumber: string;
    participantName: string;
    organizationName: string;
    courseTitle: string;
    issueDate: string;
    durationHours: number;
    status: string;
  }>> {
    const clean = query.trim().toLowerCase();
    if (clean.length < MIN_PUBLIC_SEARCH_LENGTH) return [];

    // An exact certificate number is the common case: look it up directly.
    const exact = (await records.certificates.findByField('certificateNumber', clean)) as Certificate[];
    const matches = exact.length
      ? exact
      : ((await records.certificates.list()) as Certificate[]).filter((c) =>
          [c.certificateNumber, c.participantName, c.organizationName, c.courseTitle]
            .filter(Boolean)
            .some((field) => String(field).toLowerCase().includes(clean))
        );

    return matches.slice(0, 10).map((c) => ({
      id: c.id,
      certificateNumber: c.certificateNumber,
      participantName: c.participantName,
      organizationName: c.organizationName,
      courseTitle: c.courseTitle,
      issueDate: c.issueDate,
      durationHours: c.durationHours,
      status: c.status
    }));
  }

  static async verifyCertificate(certNumber: string): Promise<{ valid: boolean; certificate?: PublicCertificate }> {
    const clean = (certNumber || '').trim();
    if (!clean) return { valid: false };
    const [certificate] = (await records.certificates.findByField('certificateNumber', clean)) as Certificate[];
    if (!certificate) return { valid: false };
    certificate.verificationCount = (certificate.verificationCount || 0) + 1;
    certificate.updatedAt = new Date().toISOString();
    await records.certificates.save(certificate, { status: certificate.status });
    return { valid: certificate.status === 'ISSUED', certificate: toPublicCertificate(certificate) };
  }

  /**
   * Download without an account: the certificate email carries a private link with the
   * certificate's full verification token as its key (the printed certificate and the public
   * verify page only ever show its first characters). Number + full key = the holder.
   */
  static async getCertificateForDownload(certNumber: string, key: string): Promise<DownloadableCertificate | null> {
    const number = (certNumber || '').trim();
    const given = (key || '').trim();
    if (!number || given.length < 20 || given.length > 200) return null;
    const [certificate] = (await records.certificates.findByField('certificateNumber', number)) as Certificate[];
    if (!certificate || certificate.status !== 'ISSUED' || !certificate.verificationToken) return null;
    const expected = Buffer.from(certificate.verificationToken);
    const actual = Buffer.from(given);
    if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) return null;
    const { participantEmail: _e, participantId: _p, pdfStorageKey: _k, ...rest } = withOfficialSignatory(certificate);
    return rest;
  }

  static async revokeCertificate(id: string, reason: string, actor: User): Promise<Certificate> {
    if (!reason?.trim()) throw Object.assign(new Error('A revocation reason is required'), { status: 400 });
    const certificate = (await records.certificates.find(id)) as Certificate | undefined;
    if (!certificate) throw Object.assign(new Error('Certificate not found'), { status: 404 });

    let orgId: string | undefined;
    if (actor.organizationId) {
      const org = (await records.organizations.find(actor.organizationId)) as Organization | undefined;
      if (org && certificate.organizationName?.toLowerCase() === org.legalName.toLowerCase()) {
        orgId = org.id;
      }
    }
    assertOrganizationAccess(actor, orgId);

    certificate.status = 'REVOKED';
    certificate.revocationReason = reason.trim();
    certificate.updatedAt = new Date().toISOString();
    await records.certificates.save(certificate, { status: certificate.status });
    await AuditLogService.log(actor, 'REVOKE', 'CERTIFICATE', id, `Revoked certificate ${certificate.certificateNumber}`);
    return withOfficialSignatory(certificate);
  }
}
