import { randomUUID } from 'crypto';
import { records } from '../repositories/mysql-record.repository';
import { AuditLogService } from './auditLog.service';
import { assertOrganizationAccess, tenantListOptions } from '../middlewares/authorization.middleware';
import { Organization, ClientSite, User } from '../types';

export class OrganizationService {
  static async getAllOrganizations(actor: User): Promise<Organization[]> {
    const scope = tenantListOptions(actor);
    if (!scope) return [];
    if (scope.organizationId) {
      const own = (await records.organizations.find(scope.organizationId)) as Organization | undefined;
      return own ? [own] : [];
    }
    return records.organizations.list();
  }
  static async upsertOrganization(org: Organization, actor: User): Promise<Organization> {
    if (!org.id || !org.legalName || !org.code) throw Object.assign(new Error('Organization id, legal name, and code are required'), { status: 400 });
    assertOrganizationAccess(actor, org.id);
    const updated = { ...org, sites: Array.isArray(org.sites) ? org.sites : [], updatedAt: new Date().toISOString() };
    await records.organizations.save(updated, { organizationId: updated.id, status: updated.status });
    await AuditLogService.log(actor, 'UPSERT', 'ORGANIZATION', updated.id, `Saved organization ${updated.legalName}`); return updated;
  }
  static async addSite(orgId: string, sitePayload: Partial<ClientSite>, actor: User): Promise<ClientSite> {
    assertOrganizationAccess(actor, orgId); const org = await records.organizations.find(orgId) as Organization | undefined;
    if (!org) throw Object.assign(new Error('Organization not found'), { status: 404 });
    if (!sitePayload.name?.trim()) throw Object.assign(new Error('Site name is required'), { status: 400 });
    const site: ClientSite = { id: `site-${randomUUID()}`, organizationId: org.id, name: sitePayload.name.trim(), siteCode: sitePayload.siteCode || `${org.code}-S${org.sites.length + 1}`, address: sitePayload.address || '', city: sitePayload.city || '', state: sitePayload.state || '', country: sitePayload.country || 'India', contactName: sitePayload.contactName || org.legalName, contactEmail: sitePayload.contactEmail || org.primaryEmail, contactPhone: sitePayload.contactPhone || org.primaryPhone, applicableStandards: sitePayload.applicableStandards || org.serviceAgreements || [], isActive: true, createdAt: new Date().toISOString() };
    org.sites.push(site); org.updatedAt = new Date().toISOString(); await records.organizations.save(org, { organizationId: org.id, status: org.status });
    await AuditLogService.log(actor, 'CREATE_SITE', 'ORGANIZATION', org.id, `Added site "${site.name}"`); return site;
  }
}
