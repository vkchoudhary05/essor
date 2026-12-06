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
