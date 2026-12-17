import { records } from '../repositories/mysql-record.repository';
import { enquiries as enquiryRepo } from '../repositories/enquiry.repository';
import { isStaff, tenantListOptions } from '../middlewares/authorization.middleware';
import { User } from '../types';
import { CertificateService } from './certificate.service';
import { TrainingService } from './training.service';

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
    const scope = tenantListOptions(actor);
    const [orgs, visits, capas, sessions, certs, enquiries] = await Promise.all([
      scope ? (scope.organizationId ? records.organizations.find(scope.organizationId).then((o) => (o ? [o] : [])) : records.organizations.list()) : Promise.resolve([]),
      scope ? records.visits.list(scope) : Promise.resolve([]),
      scope ? records.capas.list(scope) : Promise.resolve([]),
      TrainingService.getAllSessions(actor),
      CertificateService.getAllCertificates(actor),
      isStaff(actor) && !actor.organizationId ? enquiryRepo.list() : Promise.resolve([])
    ]);

    return {
      totalOrgs: orgs.length,
      totalSites: orgs.reduce((n: number, o: any) => n + (o.sites?.length || 0), 0),
      upcomingVisits: visits.filter((v: any) => ['PLANNED', 'CONFIRMED'].includes(v.status)).length,
      visitsAwaitingReview: visits.filter((v: any) => v.status === 'SUBMITTED_FOR_REVIEW').length,
      scheduledSessions: sessions.filter((s: any) => ['PUBLISHED', 'IN_PROGRESS'].includes(s.status)).length,
      pendingApprovals: sessions.reduce(
        (n: number, s: any) => n + (s.enrollments || []).filter((e: any) => e.completionStatus === 'SUBMITTED_FOR_APPROVAL').length,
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
