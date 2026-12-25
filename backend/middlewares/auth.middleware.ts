import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../types';
import { authenticateToken } from '../services/auth.service';

/**
 * Middleware to resolve the active user/role from headers or system defaults
 */
export async function authMiddleware(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  const publicRequest =
    req.path === '/health' ||
    req.path === '/openapi.json' ||
    req.path === '/auth/login' ||
    req.path === '/auth/register' ||
    req.path === '/auth/forgot-password' ||
    req.path === '/auth/reset-password' ||
    req.path === '/auth/setup-status' ||
    req.path === '/auth/setup-admin' ||
    (req.path === '/enquiries' && req.method === 'POST') ||
    (req.path === '/services' && req.method === 'GET') ||
    (req.path === '/courses' && req.method === 'GET') ||
    (req.path === '/cms' && req.method === 'GET') ||
    (req.path === '/reviews/google' && req.method === 'GET') ||
    (req.path === '/certificates/search' && req.method === 'GET') ||
    (req.path === '/certificates/verify' && req.method === 'GET') ||
    req.path.startsWith('/certificates/verify/') ||
    (req.path === '/certificates/download' && req.method === 'POST') ||
    req.path.startsWith('/ai/') ||
    req.path.startsWith('/guidance/') ||
    req.path === '/training/registrations/order' ||
    req.path.startsWith('/training/payu/') ||
    req.path === '/brochure/request' ||
    req.path === '/brochure/download';
  if (publicRequest) { next(); return; }
  const token = req.header('Authorization')?.replace(/^Bearer\s+/i, '');
  if (!token) { res.status(401).json({ success: false, error: 'Authentication is required' }); return; }
  try { const user = await authenticateToken(token); if (!user) { res.status(401).json({ success: false, error: 'Invalid or expired session' }); return; } req.actor = user; next(); } catch { res.status(401).json({ success: false, error: 'Invalid or expired session' }); }
}

/**
 * Helper to ensure an actor exists on the request
 */
export function getActor(req: AuthenticatedRequest) {
  if (req.actor) return req.actor;
  const error = new Error('Authentication is required');
  (error as any).status = 401;
  throw error;
}
