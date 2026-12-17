import { NextFunction, Request, RequestHandler, Response } from 'express';

interface WindowEntry { count: number; resetAt: number; }

/**
 * Lightweight in-process fixed-window limiter for public API abuse protection.
 * Deployments with multiple instances should additionally enforce limits at the
 * reverse proxy/WAF or replace this with a shared-store limiter.
 */
function createRateLimiter(options: {
  name: string;
  windowMs: () => number;
  limit: () => number;
  message: string;
}): RequestHandler {
  const requests = new Map<string, WindowEntry>();

  // Drop expired windows so the map cannot grow without bound.
  const sweep = setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of requests) {
      if (entry.resetAt <= now) requests.delete(key);
    }
  }, 60_000);
  sweep.unref();

  return (req: Request, res: Response, next: NextFunction): void => {
    const now = Date.now();
    const windowMs = options.windowMs();
    const limit = options.limit();
    const key = `${options.name}:${req.ip || req.socket.remoteAddress || 'unknown'}`;
    const entry = requests.get(key);
    const current = !entry || entry.resetAt <= now ? { count: 0, resetAt: now + windowMs } : entry;

    current.count += 1;
    requests.set(key, current);
    res.setHeader('RateLimit-Limit', String(limit));
    res.setHeader('RateLimit-Remaining', String(Math.max(0, limit - current.count)));
    res.setHeader('RateLimit-Reset', String(Math.ceil(current.resetAt / 1000)));
    if (current.count > limit) {
      res.setHeader('Retry-After', String(Math.ceil((current.resetAt - now) / 1000)));
      res.status(429).json({ success: false, error: options.message });
      return;
    }
    next();
  };
}

const numberFromEnv = (name: string, fallback: number): number => {
  const value = Number(process.env[name]);
  return Number.isFinite(value) && value > 0 ? value : fallback;
};

/** General limit for every API request. */
export const apiRateLimit = createRateLimiter({
  name: 'api',
  windowMs: () => numberFromEnv('RATE_LIMIT_WINDOW_MS', 60_000),
  limit: () => numberFromEnv('RATE_LIMIT_MAX', 120),
  message: 'Too many requests. Please try again later.'
});

/** Stricter limit for password guessing and account creation endpoints. */
export const authRateLimit = createRateLimiter({
  name: 'auth',
  windowMs: () => numberFromEnv('AUTH_RATE_LIMIT_WINDOW_MS', 15 * 60_000),
  limit: () => numberFromEnv('AUTH_RATE_LIMIT_MAX', 10),
  message: 'Too many sign-in attempts. Please wait a few minutes and try again.'
});
