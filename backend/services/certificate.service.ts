import { records } from '../repositories/mysql-record.repository';
import { AuditLogService } from './auditLog.service';
import { assertOrganizationAccess } from '../middlewares/authorization.middleware';
import { Certificate, Organization, User } from '../types';

export class CertificateService {
  static async getAllCertificates(actor?: User): Promise<Certificate[]> {
    const all = (await records.certificates.list()) as Certificate[];
    if (!actor) return all;

    if (actor.role === 'PARTICIPANT') {
      return all.filter((c) => c.participantEmail.toLowerCase() === actor.email.toLowerCase());
    }

    if (actor.organizationId) {
      const org = (await records.organizations.find(actor.organizationId)) as Organization | undefined;
      const orgNameLower = org?.legalName?.toLowerCase();
      return all.filter(
        (c) =>
          (orgNameLower && c.organizationName?.toLowerCase() === orgNameLower) ||
          c.organizationName === actor.organizationId ||
          c.participantEmail.toLowerCase() === actor.email.toLowerCase()
      );
    }

    return all;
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
    if (!clean) return [];
    const all = (await records.certificates.list()) as Certificate[];
    return all
      .filter((c) =>
        [c.certificateNumber, c.participantName, c.organizationName, c.courseTitle]
          .filter(Boolean)
          .some((field) => String(field).toLowerCase().includes(clean))
      )
      .slice(0, 10)
      .map((c) => ({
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

  static async verifyCertificate(certNumber: string): Promise<{ valid: boolean; certificate?: Certificate }> {
    const all = (await records.certificates.list()) as Certificate[];
    const certificate = all.find((c) => c.certificateNumber.toLowerCase() === certNumber.trim().toLowerCase());
    if (!certificate) return { valid: false };
    certificate.verificationCount = (certificate.verificationCount || 0) + 1;
    certificate.updatedAt = new Date().toISOString();
    await records.certificates.save(certificate, { status: certificate.status });
    return { valid: certificate.status === 'ISSUED', certificate };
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
    return certificate;
  }
}
