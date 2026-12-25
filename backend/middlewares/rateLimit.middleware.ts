import { NextFunction, Request, RequestHandler, Response } from 'express';

interface WindowEntry { count: number; resetAt: number; }

/**
 * The visitor's own IP. On Hostinger every request reaches Node through LiteSpeed (and the CDN),
 * so req.ip is the proxy's address unless "trust proxy" happens to match the hop count — and
 * then all visitors would share ONE limit. The first X-Forwarded-For entry is the original client.
 * A client can fake that header, which only weakens these per-network limits; the per-account
 * login lock below is keyed by email alone, so it cannot be dodged that way.
 */
export function clientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  const first = (Array.isArray(forwarded) ? forwarded[0] : forwarded)?.split(',')[0]?.trim();
  return (first && first.length <= 64 ? first : '') || req.ip || req.socket.remoteAddress || 'unknown';
}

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
  /** Extra key material (e.g. the email being signed in to) appended to the client IP. */
  key?: (req: Request) => string;
  /** Key on key() alone, without the client IP (per-account limits). */
  ignoreIp?: boolean;
  /** Only count requests that fail (status >= 400), so successful sign-ins never use up the limit. */
  countOnlyFailures?: boolean;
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
    const key = `${options.name}:${options.ignoreIp ? '' : clientIp(req)}${options.key ? `:${options.key(req)}` : ''}`;
    const entry = requests.get(key);
    const current = !entry || entry.resetAt <= now ? { count: 0, resetAt: now + windowMs } : entry;

    current.count += 1;
    requests.set(key, current);
    if (options.countOnlyFailures) {
      // Give the attempt back once we know it succeeded.
      res.on('finish', () => {
        if (res.statusCode < 400 && current.count > 0) current.count -= 1;
      });
    }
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

/** General limit for every API request. Sized for a whole class or office sharing one IP (a page load makes ~5-8 calls). */
export const apiRateLimit = createRateLimiter({
  name: 'api',
  windowMs: () => numberFromEnv('RATE_LIMIT_WINDOW_MS', 60_000),
  limit: () => numberFromEnv('RATE_LIMIT_MAX', 600),
  message: 'Too many requests. Please try again later.'
});

/** Strict limit for the one-time admin setup endpoint (every attempt counts). */
export const authRateLimit = createRateLimiter({
  name: 'auth',
  windowMs: () => numberFromEnv('AUTH_RATE_LIMIT_WINDOW_MS', 15 * 60_000),
  limit: () => numberFromEnv('AUTH_RATE_LIMIT_MAX', 10),
  message: 'Too many sign-in attempts. Please wait a few minutes and try again.'
});

const attemptedEmail = (req: Request): string =>
  String((req.body as { email?: unknown } | undefined)?.email ?? '').trim().toLowerCase().slice(0, 254);

/**
 * Login: only failed attempts count. Per account (10 per 15 min, from anywhere) to stop
 * password guessing, and per network (50 per 15 min) to slow guessing across many accounts.
 * Successful sign-ins never count, so a whole class on one office network can log in.
 */
const loginAccountLimit = createRateLimiter({
  name: 'login-account',
  windowMs: () => numberFromEnv('AUTH_RATE_LIMIT_WINDOW_MS', 15 * 60_000),
  limit: () => numberFromEnv('AUTH_RATE_LIMIT_MAX', 10),
  key: attemptedEmail,
  ignoreIp: true,
  countOnlyFailures: true,
  message: 'Too many failed sign-in attempts for this account. Please wait 15 minutes or reset your password.'
});
const loginNetworkLimit = createRateLimiter({
  name: 'login-network',
  windowMs: () => numberFromEnv('AUTH_RATE_LIMIT_WINDOW_MS', 15 * 60_000),
  limit: () => numberFromEnv('LOGIN_NETWORK_FAILURE_MAX', 50),
  countOnlyFailures: true,
  message: 'Too many failed sign-in attempts from your network. Please wait a few minutes and try again.'
});
export const loginRateLimit: RequestHandler[] = [loginNetworkLimit, loginAccountLimit];

/** Sign-up: generous per-network limit so a training batch can register from one office. */
export const registerRateLimit = createRateLimiter({
  name: 'register',
  windowMs: () => numberFromEnv('AUTH_RATE_LIMIT_WINDOW_MS', 15 * 60_000),
  limit: () => numberFromEnv('REGISTER_RATE_LIMIT_MAX', 50),
  message: 'Too many accounts created from your network. Please wait a few minutes and try again.'
});

/**
 * Forgot password: 5 code requests per email and 20 per network every 15 minutes, so the
 * endpoint cannot be used to flood someone's inbox.
 */
export const passwordResetRequestLimit: RequestHandler[] = [
  createRateLimiter({
    name: 'reset-request-network',
    windowMs: () => 15 * 60_000,
    limit: () => numberFromEnv('RESET_REQUEST_NETWORK_MAX', 20),
    message: 'Too many reset requests from your network. Please wait a few minutes and try again.'
  }),
  createRateLimiter({
    name: 'reset-request-account',
    windowMs: () => 15 * 60_000,
    limit: () => 5,
    key: attemptedEmail,
    ignoreIp: true,
    message: 'Too many reset codes requested for this email. Please wait 15 minutes and try again.'
  })
];

/** Entering the code: failed tries count, per network (the code itself also allows only 5 tries). */
export const passwordResetConfirmLimit = createRateLimiter({
  name: 'reset-confirm-network',
  windowMs: () => 15 * 60_000,
  limit: () => numberFromEnv('RESET_CONFIRM_NETWORK_MAX', 30),
  countOnlyFailures: true,
  message: 'Too many wrong codes from your network. Please wait a few minutes and try again.'
});

/**
 * Public forms that create records and send email (enquiries, call-backs, bookings):
 * enough for an office sharing one connection, too few for a spam script.
 */
export const publicFormLimit = createRateLimiter({
  name: 'public-form',
  windowMs: () => 15 * 60_000,
  limit: () => numberFromEnv('PUBLIC_FORM_MAX', 30),
  message: 'Too many submissions from your network. Please wait a few minutes and try again.'
});

/** The public AI advisor (each question costs an AI call). */
export const aiQueryLimit = createRateLimiter({
  name: 'ai-query',
  windowMs: () => 10 * 60_000,
  limit: () => numberFromEnv('AI_QUERY_MAX', 40),
  message: 'You have asked a lot of questions in a short time. Please wait a few minutes.'
});

/** Payment status checks (each one may call PayU). The training page polls every 10 s. */
export const paymentStatusLimit = createRateLimiter({
  name: 'payment-status',
  windowMs: () => 60_000,
  limit: () => numberFromEnv('PAYMENT_STATUS_MAX', 30),
  message: 'Too many payment checks. Please wait a moment.'
});
