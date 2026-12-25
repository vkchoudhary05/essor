import { UserRole } from '../types';

/**
 * Which admin-panel sections and actions each staff role can use. This mirrors the server's
 * route permissions (backend/routes/*.routes.ts, roleGroups in authorization.middleware.ts),
 * so a role never sees a button the server would refuse. The server still enforces it.
 */
const OPERATIONS: UserRole[] = ['SUPER_ADMIN', 'ADMIN', 'OPERATIONS_MANAGER'];
const CONTENT: UserRole[] = ['SUPER_ADMIN', 'ADMIN', 'CONTENT_MANAGER'];
const SALES: UserRole[] = ['SUPER_ADMIN', 'ADMIN', 'OPERATIONS_MANAGER', 'SALES'];

export type AdminSectionId =
  | 'DASHBOARD'
  | 'TRAINING_DESK'
  | 'CERTIFICATES'
  | 'SESSIONS'
  | 'TRAINING'
  | 'ENQUIRIES'
  | 'BROCHURES'
  | 'ORGANIZATIONS'
  | 'VISITS'
  | 'CAPA'
  | 'SERVICES'
  | 'CONTENT'
  | 'AUDIT_LOGS'
  | 'API_DOCS';

const SECTION_ROLES: Record<AdminSectionId, UserRole[]> = {
  DASHBOARD: ['SUPER_ADMIN', 'ADMIN', 'OPERATIONS_MANAGER', 'SALES', 'CONTENT_MANAGER'],
  TRAINING_DESK: OPERATIONS,
  CERTIFICATES: OPERATIONS,
  SESSIONS: OPERATIONS,
  TRAINING: CONTENT,
  ENQUIRIES: SALES,
  BROCHURES: SALES,
  ORGANIZATIONS: OPERATIONS,
  VISITS: OPERATIONS,
  CAPA: OPERATIONS,
  SERVICES: CONTENT,
  CONTENT: CONTENT,
  AUDIT_LOGS: ['SUPER_ADMIN', 'ADMIN'],
  API_DOCS: ['SUPER_ADMIN']
};

export function canOpenAdminSection(role: UserRole, section: string): boolean {
  const allowed = SECTION_ROLES[section as AdminSectionId];
  return !!allowed && allowed.includes(role);
}

export const adminCan = {
  /** Issue / revoke certificates, instant certificates. */
  issueCertificates: (role: UserRole) => OPERATIONS.includes(role),
  /** Approve a visit report or close a corrective action (server: REVIEWERS). */
  approveReports: (role: UserRole) => ['SUPER_ADMIN', 'ADMIN', 'AUDITOR_CONSULTANT'].includes(role),
  /** Create portal logins for client staff (server: POST /auth/users). */
  createLogins: (role: UserRole) => ['SUPER_ADMIN', 'ADMIN'].includes(role)
};
