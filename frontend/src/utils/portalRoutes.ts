import { UserRole } from '../types';

export const ADMIN_PANEL_ROLES: UserRole[] = ['SUPER_ADMIN', 'ADMIN', 'OPERATIONS_MANAGER', 'SALES', 'CONTENT_MANAGER'];

/** The workspace each role lands on after signing in. */
export function getDefaultRouteForRole(role: UserRole): string {
  if (ADMIN_PANEL_ROLES.includes(role)) return '/admin';
  if (role === 'TRAINER') return '/trainer';
  if (role === 'AUDITOR_CONSULTANT') return '/consultant';
  if (role === 'CLIENT_ADMIN' || role === 'CLIENT_STAFF') return '/client';
  return '/participant';
}

/** Short label for the signed-in user's workspace link. */
export function getWorkspaceLabel(role: UserRole): string {
  if (ADMIN_PANEL_ROLES.includes(role)) return 'Admin console';
  if (role === 'TRAINER') return 'Trainer workspace';
  if (role === 'AUDITOR_CONSULTANT') return 'Consultant workspace';
  if (role === 'CLIENT_ADMIN' || role === 'CLIENT_STAFF') return 'Company portal';
  return 'My trainings';
}
