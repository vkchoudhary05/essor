import { NextFunction, Request, Response } from 'express';

interface WindowEntry { count: number; resetAt: number; }
const requests = new Map<string, WindowEntry>();

/** Lightweight in-process limiter for public API abuse protection.
 * Deployments with multiple instances should additionally enforce this at the
 * reverse proxy/WAF or replace it with a shared-store limiter. */
export function apiRateLimit(req: Request, res: Response, next: NextFunction): void {
  const now = Date.now();
  const windowMs = Number(process.env.RATE_LIMIT_WINDOW_MS || 60_000);
  const limit = Number(process.env.RATE_LIMIT_MAX || 120);
  const key = req.ip || req.socket.remoteAddress || 'unknown';
  const entry = requests.get(key);
  const current = !entry || entry.resetAt <= now ? { count: 0, resetAt: now + windowMs } : entry;

  current.count += 1;
  requests.set(key, current);
  res.setHeader('RateLimit-Limit', String(limit));
  res.setHeader('RateLimit-Remaining', String(Math.max(0, limit - current.count)));
  res.setHeader('RateLimit-Reset', String(Math.ceil(current.resetAt / 1000)));
  if (current.count > limit) {
    res.setHeader('Retry-After', String(Math.ceil((current.resetAt - now) / 1000)));
    res.status(429).json({ success: false, error: 'Too many requests. Please try again later.' });
    return;
  }
  next();
}
