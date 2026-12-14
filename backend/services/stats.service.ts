import { records } from '../repositories/mysql-record.repository';
import { enquiries as enquiryRepo } from '../repositories/enquiry.repository';
import { User } from '../types';

export interface DashboardStats {
  totalOrgs: number;
  totalSites: number;
  upcomingVisits: number;
  visitsAwaitingReview: number;
  scheduledSessions: number;
  pendingApprovals: number;
  issuedCerts: number;
  openCapas: number;
  overdueCapas: number;
  newEnquiries: number;
  totalEnquiries: number;
}

export class StatsService {
  static async getDashboardStats(actor: User): Promise<DashboardStats> {
    const orgs = await records.organizations.list(actor.organizationId ? { organizationId: actor.organizationId } : {});
    const [visits, sessions, certs, capas, enquiries] = await Promise.all([
      records.visits.list(actor.organizationId ? { organizationId: actor.organizationId } : {}),
      records.sessions.list(actor.organizationId ? { organizationId: actor.organizationId } : {}),
      records.certificates.list(),
      records.capas.list(actor.organizationId ? { organizationId: actor.organizationId } : {}),
      actor.organizationId ? Promise.resolve([]) : enquiryRepo.list()
    ]);

    return {
      totalOrgs: orgs.length,
      totalSites: orgs.reduce((n: number, o: any) => n + (o.sites?.length || 0), 0),
      upcomingVisits: visits.filter((v: any) => ['PLANNED', 'CONFIRMED'].includes(v.status)).length,
      visitsAwaitingReview: visits.filter((v: any) => v.status === 'SUBMITTED_FOR_REVIEW').length,
      scheduledSessions: sessions.filter((s: any) => ['PUBLISHED', 'IN_PROGRESS'].includes(s.status)).length,
      pendingApprovals: sessions.reduce(
        (n: number, s: any) => n + s.enrollments.filter((e: any) => e.completionStatus === 'SUBMITTED_FOR_APPROVAL').length,
        0
      ),
      issuedCerts: certs.filter((c: any) => c.status === 'ISSUED').length,
      openCapas: capas.filter((c: any) => c.status !== 'CLOSED').length,
      overdueCapas: capas.filter((c: any) => c.isOverdue || (c.status !== 'CLOSED' && new Date(c.dueDate) < new Date())).length,
      newEnquiries: enquiries.filter((e: any) => e.status === 'NEW').length,
      totalEnquiries: enquiries.length
    };
  }
}
