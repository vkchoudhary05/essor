import { NextFunction, Response } from 'express';
import { AuthenticatedRequest, User, UserRole } from '../types';

const STAFF: UserRole[] = ['SUPER_ADMIN', 'ADMIN', 'OPERATIONS_MANAGER', 'SALES', 'CONTENT_MANAGER'];
const OPERATIONS: UserRole[] = ['SUPER_ADMIN', 'ADMIN', 'OPERATIONS_MANAGER'];
const REVIEWERS: UserRole[] = ['SUPER_ADMIN', 'ADMIN', 'AUDITOR_CONSULTANT'];

export function requireRoles(...roles: UserRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.actor) { res.status(401).json({ success: false, error: 'Authentication is required' }); return; }
    if (!roles.includes(req.actor.role)) { res.status(403).json({ success: false, error: 'You do not have permission for this operation' }); return; }
    next();
  };
}

export const roleGroups = { STAFF, OPERATIONS, REVIEWERS };

/** Roles that work across client organizations (ESSOR staff, trainers, auditors). */
const CROSS_TENANT: UserRole[] = [...STAFF, 'TRAINER', 'AUDITOR_CONSULTANT'];

export function isCrossTenant(actor: User): boolean {
  return CROSS_TENANT.includes(actor.role);
}

export function isStaff(actor: User): boolean {
  return STAFF.includes(actor.role);
}

/**
 * Repository list options for tenant-scoped reads.
 * - users bound to an organization only see that organization;
 * - cross-tenant roles without an organization see everything;
 * - everyone else (e.g. self-registered participants) sees nothing.
 * Returns null when the actor may not read any tenant records.
 */
export function tenantListOptions(actor: User): { organizationId?: string } | null {
  if (actor.organizationId) return { organizationId: actor.organizationId };
  if (isCrossTenant(actor)) return {};
  return null;
}

/** Enforces tenant ownership for a record that carries an organizationId. */
export function canAccessOrganization(actor: User, organizationId?: string): boolean {
  if (STAFF.includes(actor.role) || actor.role === 'TRAINER' || actor.role === 'AUDITOR_CONSULTANT') return true;
  return Boolean(actor.organizationId && organizationId && actor.organizationId === organizationId);
}

export function assertOrganizationAccess(actor: User, organizationId?: string): void {
  if (!canAccessOrganization(actor, organizationId)) {
    const error = new Error('You cannot access records for another organization');
    (error as Error & { status?: number }).status = 403;
    throw error;
  }
}
