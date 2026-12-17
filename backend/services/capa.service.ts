import { randomUUID } from 'crypto';
import { records } from '../repositories/mysql-record.repository';
import { AuditLogService } from './auditLog.service';
import { assertOrganizationAccess, isCrossTenant, tenantListOptions } from '../middlewares/authorization.middleware';
import { CorrectiveAction, User } from '../types';

/** Statuses a client user may set themselves; review outcomes are reserved for reviewers. */
const CLIENT_SETTABLE_STATUSES: CorrectiveAction['status'][] = ['OPEN', 'ASSIGNED', 'IN_PROGRESS'];

export class CapaService {
  static async getAllCapas(actor: User): Promise<CorrectiveAction[]> {
    const scope = tenantListOptions(actor);
    if (!scope) return [];
    return records.capas.list(scope);
  }

  static async upsertCapa(capa: CorrectiveAction, actor: User): Promise<CorrectiveAction> {
    if (!capa.id || !capa.organizationId || !capa.siteId || !capa.findingTitle || !capa.dueDate) throw Object.assign(new Error('CAPA id, organization, site, finding title, and due date are required'), { status: 400 });
    assertOrganizationAccess(actor, capa.organizationId);
    let updated: CorrectiveAction = { ...capa, evidenceList: Array.isArray(capa.evidenceList) ? capa.evidenceList : [], updatedAt: new Date().toISOString() };

    if (!isCrossTenant(actor)) {
      // Client users cannot close, approve, or rewrite review outcomes of a CAPA.
      const existing = (await records.capas.find(capa.id)) as CorrectiveAction | undefined;
      if (existing) {
        assertOrganizationAccess(actor, existing.organizationId);
        updated = {
          ...updated,
          organizationId: existing.organizationId,
          status: CLIENT_SETTABLE_STATUSES.includes(updated.status) && CLIENT_SETTABLE_STATUSES.includes(existing.status) ? updated.status : existing.status,
          evidenceList: existing.evidenceList,
          reviewerComments: existing.reviewerComments,
          closedBy: existing.closedBy,
          closedAt: existing.closedAt,
          createdAt: existing.createdAt
        };
      } else {
        updated = {
          ...updated,
          status: CLIENT_SETTABLE_STATUSES.includes(updated.status) ? updated.status : 'OPEN',
          reviewerComments: undefined,
          closedBy: undefined,
          closedAt: undefined
        };
      }
    }

    await records.capas.save(updated, { organizationId: updated.organizationId, status: updated.status });
    await AuditLogService.log(actor, 'UPSERT', 'CAPA', updated.id, `Saved CAPA ${updated.referenceNumber}`);
    return updated;
  }

  static async attachEvidence(id: string, payload: { filename?: string; notes?: string }, actor: User): Promise<CorrectiveAction> {
    const target = await records.capas.find(id) as CorrectiveAction | undefined;
    if (!target) throw Object.assign(new Error('CAPA not found'), { status: 404 });
    assertOrganizationAccess(actor, target.organizationId);
    if (!payload.filename?.trim()) throw Object.assign(new Error('Evidence filename is required'), { status: 400 });
    if (target.status === 'CLOSED') throw Object.assign(new Error('This CAPA is already closed'), { status: 409 });
    target.evidenceList.push({ id: `ev-${randomUUID()}`, uploadedBy: actor.name, uploadedByRole: actor.role, filename: payload.filename.trim(), notes: payload.notes?.trim() || '', createdAt: new Date().toISOString() });
    target.status = 'SUBMITTED_FOR_REVIEW';
    target.updatedAt = new Date().toISOString();
    await records.capas.save(target, { organizationId: target.organizationId, status: target.status });
    await AuditLogService.log(actor, 'SUBMIT_EVIDENCE', 'CAPA', id, `Submitted evidence for ${target.referenceNumber}`);
    return target;
  }

  static async reviewCapa(id: string, decision: 'APPROVED' | 'REJECTED', comments: string | undefined, actor: User): Promise<CorrectiveAction> {
    const target = await records.capas.find(id) as CorrectiveAction | undefined;
    if (!target) throw Object.assign(new Error('CAPA not found'), { status: 404 });
    assertOrganizationAccess(actor, target.organizationId);
    if (!['APPROVED', 'REJECTED'].includes(decision)) throw Object.assign(new Error('Invalid review decision'), { status: 400 });
    target.status = decision === 'APPROVED' ? 'CLOSED' : 'REJECTED_FOR_REWORK';
    target.reviewerComments = comments?.trim();
    if (decision === 'APPROVED') { target.closedBy = actor.name; target.closedAt = new Date().toISOString(); }
    target.updatedAt = new Date().toISOString();
    await records.capas.save(target, { organizationId: target.organizationId, status: target.status });
    await AuditLogService.log(actor, 'REVIEW_CAPA', 'CAPA', id, `${decision} CAPA ${target.referenceNumber}`);
    return target;
  }
}
