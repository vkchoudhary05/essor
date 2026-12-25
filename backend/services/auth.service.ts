import jwt from 'jsonwebtoken';
import { createHmac, randomBytes, randomInt, randomUUID, scrypt as scryptCallback, timingSafeEqual } from 'crypto';
import { promisify } from 'util';
import { db, isMySqlConnected } from '../config/database';
import { records } from '../repositories/mysql-record.repository';
import { ServerStore } from '../store';
import { AuditLogService } from './auditLog.service';
import { EmailService } from './email.service';
import { User, UserRole } from '../types';

const scrypt = promisify(scryptCallback);
const tokenLifetimeSeconds = Number(process.env.AUTH_TOKEN_TTL_SECONDS || 60 * 60 * 8);
const fallbackSecret = randomBytes(32).toString('hex');
const revokedTokenHashes = new Set<string>();

/** Which login tab the user signed in from. Each tab only admits its own account types. */
export type LoginPortal = 'STUDENT' | 'COMPANY' | 'ADMIN';

const PORTAL_ROLES: Record<LoginPortal, string[]> = {
  STUDENT: ['PARTICIPANT'],
  COMPANY: ['CLIENT_ADMIN', 'CLIENT_STAFF'],
  ADMIN: ['SUPER_ADMIN', 'ADMIN', 'OPERATIONS_MANAGER', 'SALES', 'CONTENT_MANAGER', 'TRAINER', 'AUDITOR_CONSULTANT']
};

const PORTAL_NAMES: Record<LoginPortal, string> = {
  STUDENT: 'Student',
  COMPANY: 'Company',
  ADMIN: 'Admin'
};

export function parseLoginPortal(value: unknown): LoginPortal | undefined {
  return value === 'STUDENT' || value === 'COMPANY' || value === 'ADMIN' ? value : undefined;
}

/** Runs after the password is verified and before a token is issued. */
function assertPortalMatches(user: User, portal?: LoginPortal): void {
  if (!portal || PORTAL_ROLES[portal].includes(user.role)) return;
  const correct = (Object.keys(PORTAL_ROLES) as LoginPortal[]).find((key) => PORTAL_ROLES[key].includes(user.role));
  throw Object.assign(
    new Error(
      correct
        ? `This is a ${PORTAL_NAMES[correct].toLowerCase()} account. Please sign in from the ${PORTAL_NAMES[correct]} tab.`
        : `This account cannot sign in to the ${PORTAL_NAMES[portal]} portal.`
    ),
    { status: 403, code: 'WRONG_PORTAL', correctPortal: correct }
  );
}

const ALLOWED_ROLES: UserRole[] = [
  'SUPER_ADMIN',
  'ADMIN',
  'OPERATIONS_MANAGER',
  'TRAINER',
  'AUDITOR_CONSULTANT',
  'CLIENT_ADMIN',
  'CLIENT_STAFF',
  'PARTICIPANT',
  'SALES',
  'CONTENT_MANAGER'
];

interface JwtClaims {
  sub: string;
  email: string;
  role: UserRole;
  organizationId?: string;
  iat?: number;
  exp?: number;
  jti?: string;
}

let warnedAboutSecret = false;
const getJwtSecret = (): string => {
  const value = process.env.JWT_SECRET?.trim() || process.env.AUTH_TOKEN_SECRET?.trim();
  if (value && value.length >= 16) return value;
  if (!warnedAboutSecret) {
    warnedAboutSecret = true;
    console.error(
      '[Auth] JWT_SECRET is missing or shorter than 16 characters. Using a temporary per-process secret: ' +
        'every restart will sign all users out. Set JWT_SECRET (32+ random characters) in the environment.'
    );
  }
  return fallbackSecret;
};

/** Emergency admin passcode; ignored unless it is at least 12 characters long. */
const MIN_PASSCODE_LENGTH = 12;
let warnedAboutPasscode = false;
function getAdminPasscode(): string | undefined {
  const value = process.env.ADMIN_PASSCODE?.trim() || process.env.BOOTSTRAP_ADMIN_PASSWORD?.trim();
  if (!value) return undefined;
  if (value.length < MIN_PASSCODE_LENGTH) {
    if (!warnedAboutPasscode) {
      warnedAboutPasscode = true;
      console.error(`[Auth] ADMIN_PASSCODE is shorter than ${MIN_PASSCODE_LENGTH} characters and is being ignored.`);
    }
    return undefined;
  }
  return value;
}

const isProduction = (): boolean =>
  process.env.NODE_ENV === 'production' || process.argv.includes('--production');

/** Looks a user up by email without loading every user record. */
async function findUserByEmail(email: string): Promise<User | undefined> {
  const [user] = (await records.users.findByField('email', email.trim().toLowerCase())) as User[];
  return user;
}

/** Called once at startup so configuration problems show up in the logs immediately. */
export function checkAuthConfiguration(): void {
  getJwtSecret();
  getAdminPasscode();
}

export async function hashPassword(password: string): Promise<string> {
  if (password.length < 8) {
    throw Object.assign(new Error('Password must contain at least 8 characters.'), { status: 400 });
  }
  const salt = randomUUID();
  const derived = (await scrypt(password, salt, 64)) as Buffer;
  return `scrypt$${salt}$${derived.toString('hex')}`;
}

async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [algorithm, salt, digest] = stored.split('$');
  if (algorithm !== 'scrypt' || !salt || !digest) return false;
  const derived = (await scrypt(password, salt, 64)) as Buffer;
  const expected = Buffer.from(digest, 'hex');
  if (derived.length !== expected.length) return false;
  return timingSafeEqual(derived, expected);
}

function safeEqualStrings(a: string, b: string): boolean {
  const hashA = createHmac('sha256', getJwtSecret()).update(a).digest();
  const hashB = createHmac('sha256', getJwtSecret()).update(b).digest();
  return timingSafeEqual(hashA, hashB);
}

export function issueToken(user: User): string {
  const claims: JwtClaims = {
    sub: user.id,
    email: user.email,
    role: user.role,
    organizationId: user.organizationId
  };
  return jwt.sign(claims, getJwtSecret(), {
    algorithm: 'HS256',
    expiresIn: tokenLifetimeSeconds,
    issuer: 'essor-compliance',
    jwtid: randomUUID()
  });
}

export async function authenticateToken(token: string): Promise<User | undefined> {
  let claims: JwtClaims;
  try {
    claims = jwt.verify(token, getJwtSecret(), {
      algorithms: ['HS256'],
      issuer: 'essor-compliance'
    }) as JwtClaims;
  } catch {
    return undefined;
  }

  if (!claims?.sub) return undefined;

  const tokenHash = createHmac('sha256', getJwtSecret()).update(token).digest('hex');
  if (isMySqlConnected()) {
    const [revoked] = await db.execute<any[]>(
      'SELECT token_hash FROM platform_revoked_tokens WHERE token_hash = ? AND expires_at > NOW()',
      [tokenHash]
    );
    if (revoked.length) return undefined;
  } else if (revokedTokenHashes.has(tokenHash)) {
    return undefined;
  }

  const user = (await records.users.find(claims.sub)) as User | undefined;
  if (!user?.isActive) return undefined;
  // Sessions started before the last password change end (e.g. after "Forgot password").
  if (user.passwordChangedAt && claims.iat && claims.iat * 1000 < Date.parse(user.passwordChangedAt) - 1000) {
    return undefined;
  }
  return user;
}

/* ------------------------------------------------------------------------------------------------
 * Forgot password: a 6-digit code sent by email.
 * Only an HMAC of the code is stored (never the code itself), in MySQL when connected so a
 * server restart does not break a code the learner already has (in memory otherwise). Codes
 * expire after 10 minutes, allow 5 tries in total and can be re-sent once a minute.
 * ---------------------------------------------------------------------------------------------- */
const RESET_CODE_MINUTES = 10;
const RESET_MAX_ATTEMPTS = 5;
const RESET_RESEND_MS = 60_000;
/** Shortest time a "send me a code" reply takes, whatever happened (see requestPasswordReset). */
const RESET_MIN_RESPONSE_MS = 1_500;
type ResetEntry = { codeHash: string; expiresAt: number; attempts: number; sentAt: number };
const memoryResetCodes = new Map<string, ResetEntry>();

/** Where reset codes are kept: MySQL when connected (survives restarts), memory otherwise. */
const resetCodes = {
  async get(email: string): Promise<ResetEntry | undefined> {
    if (isMySqlConnected()) {
      const [rows] = await db.execute<any[]>(
        'SELECT code_hash, expires_at, attempts, sent_at FROM password_reset_codes WHERE email = ?',
        [email]
      );
      const r = rows[0];
      return r ? { codeHash: r.code_hash, expiresAt: Number(r.expires_at), attempts: Number(r.attempts), sentAt: Number(r.sent_at) } : undefined;
    }
    return memoryResetCodes.get(email);
  },
  async set(email: string, entry: ResetEntry): Promise<void> {
    if (isMySqlConnected()) {
      await db.execute(
        `INSERT INTO password_reset_codes (email, code_hash, expires_at, attempts, sent_at) VALUES (?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE code_hash = VALUES(code_hash), expires_at = VALUES(expires_at), attempts = VALUES(attempts), sent_at = VALUES(sent_at)`,
        [email, entry.codeHash, entry.expiresAt, entry.attempts, entry.sentAt]
      );
      return;
    }
    memoryResetCodes.set(email, entry);
  },
  /** Uses up one try before the code is compared, so parallel guesses cannot exceed the limit. */
  async takeAttempt(email: string): Promise<ResetEntry | undefined> {
    if (isMySqlConnected()) {
      const [result] = await db.execute<any>(
        'UPDATE password_reset_codes SET attempts = attempts + 1 WHERE email = ? AND attempts < ? AND expires_at > ?',
        [email, RESET_MAX_ATTEMPTS, Date.now()]
      );
      if (!result?.affectedRows) return undefined;
      return this.get(email);
    }
    const entry = memoryResetCodes.get(email);
    if (!entry || entry.expiresAt <= Date.now() || entry.attempts >= RESET_MAX_ATTEMPTS) return undefined;
    entry.attempts += 1;
    return entry;
  },
  async delete(email: string): Promise<void> {
    if (isMySqlConnected()) {
      await db.execute('DELETE FROM password_reset_codes WHERE email = ?', [email]);
      return;
    }
    memoryResetCodes.delete(email);
  },
  async purgeExpired(): Promise<void> {
    const now = Date.now();
    if (isMySqlConnected()) {
      await db.execute('DELETE FROM password_reset_codes WHERE expires_at <= ?', [now]);
      return;
    }
    for (const [email, entry] of memoryResetCodes) if (entry.expiresAt <= now) memoryResetCodes.delete(email);
  }
};

const hashResetCode = (email: string, code: string): string =>
  createHmac('sha256', getJwtSecret()).update(`password-reset:${email}:${code}`).digest('hex');

/** Students' mail comes from the training mailbox; company and staff mail from the business one. */
const mailCategoryFor = (user: User) => (user.role === 'PARTICIPANT' ? 'STUDENT_TRAINING' : 'BUSINESS') as 'STUDENT_TRAINING' | 'BUSINESS';

async function hasActiveCredential(email: string): Promise<boolean> {
  if (isMySqlConnected()) {
    const [rows] = await db.execute<any[]>('SELECT id FROM platform_auth_users WHERE email = ? AND is_active = 1', [email]);
    return rows.length > 0;
  }
  return ServerStore.getState().authCredentials.some((c) => c.email.toLowerCase() === email && c.isActive);
}

async function storeNewPasswordHash(email: string, passwordHash: string): Promise<void> {
  if (isMySqlConnected()) {
    await db.execute('UPDATE platform_auth_users SET password_hash = ? WHERE email = ?', [passwordHash, email]);
    return;
  }
  const state = ServerStore.getState();
  const credential = state.authCredentials.find((c) => c.email.toLowerCase() === email);
  if (!credential) throw Object.assign(new Error('Account not found'), { status: 400 });
  credential.passwordHash = passwordHash;
  credential.updatedAt = new Date().toISOString();
  ServerStore.saveState();
}

// Drop expired codes now and then so the map stays small.
setInterval(() => {
  resetCodes.purgeExpired().catch(() => undefined);
}, 5 * 60_000).unref();

async function hasInitializedCredentials(): Promise<boolean> {
  if (getAdminPasscode()) {
    return true;
  }
  if (isMySqlConnected()) {
    const [rows] = await db.execute<any[]>('SELECT id FROM platform_auth_users WHERE is_active = 1 LIMIT 1');
    return rows.length > 0;
  }
  const state = ServerStore.getState();
  return Array.isArray(state.authCredentials) && state.authCredentials.some((c) => c.isActive);
}

export class AuthService {
  static async getSetupStatus(): Promise<{
    requiresSetup: boolean;
    defaultAdminEmail: string;
    defaultAdminName: string;
  }> {
    const initialized = await hasInitializedCredentials();
    if (initialized) {
      // Never disclose administrator identities on this public endpoint once setup is complete.
      return { requiresSetup: false, defaultAdminEmail: '', defaultAdminName: '' };
    }
    // Pre-filling the form is a local-development convenience only: on the live site this
    // endpoint is public, so it must not reveal who the administrator is.
    const [primaryAdmin] = isProduction()
      ? []
      : ((await records.users.findByField('role', 'SUPER_ADMIN')) as User[]);
    return {
      requiresSetup: true,
      defaultAdminEmail: primaryAdmin?.email || '',
      defaultAdminName: primaryAdmin?.name || ''
    };
  }

  static async setupAdmin(input: {
    name?: string;
    email?: string;
    password: string;
    setupToken?: string;
  }): Promise<{ user: User; token: string }> {
    // First-run setup is a public endpoint, so it must be gated by a server-side secret
    // in production; otherwise the first visitor to a fresh database could claim SUPER_ADMIN.
    const expectedSetupToken = process.env.ADMIN_SETUP_TOKEN?.trim();
    if (expectedSetupToken) {
      if (typeof input.setupToken !== 'string' || !safeEqualStrings(input.setupToken.trim(), expectedSetupToken)) {
        throw Object.assign(new Error('A valid setup token is required to initialize the administrator account.'), { status: 403 });
      }
    } else if (isProduction()) {
      throw Object.assign(
        new Error('First-run setup is disabled in production until ADMIN_SETUP_TOKEN is set on the server (or run npm run bootstrap:admin).'),
        { status: 403 }
      );
    }

    const alreadyInitialized = await hasInitializedCredentials();
    if (alreadyInitialized) {
      throw Object.assign(
        new Error('Administrator credentials are already configured. Please sign in with your password.'),
        { status: 409 }
      );
    }

    const password = typeof input.password === 'string' ? input.password : '';
    if (password.length < 8 || password.length > 128) {
      throw Object.assign(new Error('Admin password must be between 8 and 128 characters.'), { status: 400 });
    }

    const [existingSuperAdmin] = (await records.users.findByField('role', 'SUPER_ADMIN')) as User[];
    const targetEmail = (input.email?.trim() || existingSuperAdmin?.email || '').toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(targetEmail)) {
      throw Object.assign(new Error('A valid administrator email is required.'), { status: 400 });
    }

    const now = new Date().toISOString();
    const targetUser: User = existingSuperAdmin
      ? {
          ...existingSuperAdmin,
          name: input.name?.trim() || existingSuperAdmin.name,
          email: targetEmail,
          role: 'SUPER_ADMIN',
          isActive: true,
          lastLoginAt: now
        }
      : {
          id: `usr-${randomUUID()}`,
          name: input.name?.trim() || 'Lead Administrator',
          email: targetEmail,
          role: 'SUPER_ADMIN',
          isActive: true,
          lastLoginAt: now
        };

    const passwordHash = await hashPassword(password);
    await records.users.save(targetUser, {
      organizationId: targetUser.organizationId,
      email: targetUser.email,
      status: targetUser.role
    });

    if (isMySqlConnected()) {
      await db.execute(
        'INSERT INTO platform_auth_users (id, email, password_hash, is_active) VALUES (?, ?, ?, 1) ON DUPLICATE KEY UPDATE email = VALUES(email), password_hash = VALUES(password_hash), is_active = 1',
        [targetUser.id, targetUser.email, passwordHash]
      );
    } else {
      const state = ServerStore.getState();
      const idx = state.authCredentials.findIndex((c) => c.id === targetUser.id || c.email === targetUser.email);
      const record = {
        id: targetUser.id,
        email: targetUser.email,
        passwordHash,
        isActive: true,
        updatedAt: now
      };
      if (idx >= 0) {
        state.authCredentials[idx] = record;
      } else {
        state.authCredentials.push(record);
      }
      ServerStore.saveState();
    }

    await AuditLogService.log(
      targetUser,
      'INITIALIZE_ADMIN',
      'USER',
      targetUser.id,
      `Initialized primary administrator account (${targetUser.email})`
    );

    return { user: targetUser, token: issueToken(targetUser) };
  }

  static async login(email: string, password: string, portal?: LoginPortal): Promise<{ user: User; token: string }> {
    const normalizedEmail = email.trim().toLowerCase();
    const envPasscode = getAdminPasscode();

    if (envPasscode && safeEqualStrings(password, envPasscode)) {
      const candidate = await findUserByEmail(normalizedEmail);
      const adminUser =
        candidate && candidate.isActive && ['SUPER_ADMIN', 'ADMIN'].includes(candidate.role) ? candidate : undefined;
      if (adminUser) {
        assertPortalMatches(adminUser, portal);
        adminUser.lastLoginAt = new Date().toISOString();
        await records.users.save(adminUser, {
          organizationId: adminUser.organizationId,
          email: adminUser.email,
          status: adminUser.role
        });
        await AuditLogService.log(adminUser, 'LOGIN', 'USER', adminUser.id, `Signed in via JWT (${adminUser.role})`);
        return { user: adminUser, token: issueToken(adminUser) };
      }
    }

    let credential: { id: string; password_hash: string; is_active: boolean | number } | undefined;

    if (isMySqlConnected()) {
      const [credentials] = await db.execute<any[]>(
        'SELECT id, password_hash, is_active FROM platform_auth_users WHERE email = ?',
        [normalizedEmail]
      );
      credential = credentials[0];
    } else {
      const state = ServerStore.getState();
      const localCred = state.authCredentials.find((c) => c.email.toLowerCase() === normalizedEmail);
      if (localCred) {
        credential = {
          id: localCred.id,
          password_hash: localCred.passwordHash,
          is_active: localCred.isActive
        };
      }
    }

    if (!credential || !credential.is_active || !(await verifyPassword(password, credential.password_hash))) {
      throw Object.assign(new Error('Invalid email or password'), { status: 401 });
    }

    const user = (await records.users.find(credential.id)) as User | undefined;
    if (!user || !user.isActive) {
      throw Object.assign(new Error('Account is unavailable'), { status: 401 });
    }

    assertPortalMatches(user, portal);
    user.lastLoginAt = new Date().toISOString();
    await records.users.save(user, {
      organizationId: user.organizationId,
      email: user.email,
      status: user.role
    });
    await AuditLogService.log(user, 'LOGIN', 'USER', user.id, `Signed in via JWT (${user.role})`);
    return { user, token: issueToken(user) };
  }

  /**
   * Lets a signed-in user edit their own profile. Only these fields can change here:
   * role, email, organization and active status are never taken from the request.
   */
  static async updateOwnProfile(actor: User, input: Record<string, unknown>): Promise<User> {
    const text = (key: string, max: number): string | undefined => {
      const value = input[key];
      if (value === undefined) return undefined;
      if (typeof value !== 'string') throw Object.assign(new Error(`${key} must be text`), { status: 400 });
      return value.replace(/[\r\n\t]+/g, ' ').trim().slice(0, max);
    };

    const name = text('name', 120);
    if (name !== undefined && name.length < 2) {
      throw Object.assign(new Error('Please enter your full name.'), { status: 400 });
    }
    const phone = text('phone', 20);
    if (phone && !/^[+\d][\d\s-]{6,19}$/.test(phone)) {
      throw Object.assign(new Error('Please enter a valid mobile number.'), { status: 400 });
    }

    const current = ((await records.users.find(actor.id)) as User | undefined) || actor;
    const updated: User = { ...current };
    if (name !== undefined) updated.name = name;
    if (phone !== undefined) updated.phone = phone;
    const optional: Array<[keyof User, number]> = [
      ['educationBackground', 120],
      ['country', 80],
      ['city', 80],
      ['collegeOrCompany', 160],
      ['designation', 120],
    ];
    for (const [key, max] of optional) {
      const value = text(key, max);
      if (value !== undefined) (updated as unknown as Record<string, unknown>)[key] = value || undefined;
    }

    await records.users.save(updated, {
      organizationId: updated.organizationId,
      email: updated.email,
      status: updated.role
    });
    await AuditLogService.log(updated, 'UPDATE_PROFILE', 'USER', updated.id, 'Updated own profile');
    return updated;
  }

  static async registerPortalAccount(input: {
    portalType?: 'STUDENT' | 'COMPANY';
    name?: string;
    email?: string;
    password?: string;
    phone?: string;
    organizationName?: string;
  }): Promise<{ user: User; token: string }> {
    const portalType = input.portalType === 'COMPANY' ? 'COMPANY' : input.portalType === 'STUDENT' ? 'STUDENT' : null;
    if (!portalType) {
      throw Object.assign(new Error('Please select Student or Company portal registration.'), { status: 400 });
    }

    const name = input.name?.trim();
    const email = input.email?.trim().toLowerCase();
    const password = typeof input.password === 'string' ? input.password : '';
    const organizationName = input.organizationName?.trim();
    const phone = input.phone?.trim();

    if (!name || !email || !/^\S+@\S+\.\S+$/.test(email)) {
      throw Object.assign(new Error('Full name and a valid email address are required.'), { status: 400 });
    }
    if (password.length < 8 || password.length > 128) {
      throw Object.assign(new Error('Password must be between 8 and 128 characters.'), { status: 400 });
    }
    if (portalType === 'COMPANY' && (!organizationName || organizationName.length < 2)) {
      throw Object.assign(new Error('Company / plant name is required for Company Portal accounts.'), { status: 400 });
    }

    if (await findUserByEmail(email)) {
      throw Object.assign(new Error('An account with this email already exists. Please sign in instead.'), { status: 409 });
    }

    const now = new Date().toISOString();
    let organizationId: string | undefined;

    if (portalType === 'COMPANY' && organizationName) {
      const [matchedOrg] = (await records.organizations.findByField('legalName', organizationName)) as Array<{
        id: string;
        legalName: string;
      }>;
      if (matchedOrg) {
        // Knowing a company's name must never grant access to its records. Additional
        // users for an existing organization are added by ESSOR or that organization's admin.
        throw Object.assign(
          new Error('This company already has an ESSOR portal account. Please ask your company administrator or ESSOR to add you.'),
          { status: 409 }
        );
      } else {
        organizationId = `org-${randomUUID()}`;
        const code = organizationName
          .replace(/[^a-zA-Z0-9]/g, '')
          .toUpperCase()
          .slice(0, 6) || 'CLIENT';
        await records.organizations.save(
          {
            id: organizationId,
            legalName: organizationName,
            code: `${code}-${organizationId.slice(-4).toUpperCase()}`,
            industry: 'Food & Beverage Processing',
            businessType: 'Food Business Operator',
            primaryEmail: email,
            primaryPhone: phone || '',
            headquartersAddress: 'India',
            assignedAccountManager: 'ESSOR Compliance Desk',
            status: 'ACTIVE',
            sites: [],
            serviceAgreements: ['FSSC 22000 / HACCP Readiness'],
            createdAt: now,
            updatedAt: now
          },
          { organizationId, status: 'ACTIVE' }
        );
      }
    }

    const assignedRole: UserRole = portalType === 'COMPANY' ? 'CLIENT_ADMIN' : 'PARTICIPANT';
    const newUser: User = {
      id: `usr-${randomUUID()}`,
      name,
      email,
      role: assignedRole,
      organizationId,
      phone,
      isActive: true,
      lastLoginAt: now
    };

    const passwordHash = await hashPassword(password);
    await records.users.save(newUser, {
      organizationId: newUser.organizationId,
      email: newUser.email,
      status: newUser.role
    });

    if (isMySqlConnected()) {
      await db.execute(
        'INSERT INTO platform_auth_users (id, email, password_hash, is_active) VALUES (?, ?, ?, 1)',
        [newUser.id, newUser.email, passwordHash]
      );
    } else {
      const state = ServerStore.getState();
      state.authCredentials.push({
        id: newUser.id,
        email: newUser.email,
        passwordHash,
        isActive: true,
        updatedAt: now
      });
      ServerStore.saveState();
    }

    await AuditLogService.log(
      newUser,
      'REGISTER',
      'USER',
      newUser.id,
      `Self-registered ${portalType} portal account (${newUser.email})`
    );

    return { user: newUser, token: issueToken(newUser) };
  }

  static async switchRole(role: UserRole, actor: User): Promise<{ user: User; token: string }> {
    if (actor.role !== 'SUPER_ADMIN') {
      throw Object.assign(new Error('Only SUPER_ADMIN may switch active role previews'), { status: 403 });
    }
    if (!ALLOWED_ROLES.includes(role)) {
      throw Object.assign(new Error('Unsupported role'), { status: 400 });
    }
    const users = (await records.users.list()) as User[];
    const matched = users.find((u) => u.role === role && u.isActive);
    const target: User = matched || {
      ...actor,
      role
    };
    await AuditLogService.log(actor, 'SWITCH_ROLE', 'USER', target.id, `Switched role context to ${role}`);
    return { user: target, token: issueToken(target) };
  }

  static async listUsers(): Promise<User[]> {
    const users = (await records.users.list()) as User[];
    return users.map(({ ...user }) => user);
  }

  static async createUser(
    input: { name?: string; email?: string; password?: string; role?: UserRole; organizationId?: string; siteId?: string },
    actor: User
  ): Promise<User> {
    const name = input.name?.trim();
    const email = input.email?.trim().toLowerCase();
    const password = input.password || '';
    const role = input.role || 'CLIENT_ADMIN';

    if (!name || !email || !/^\S+@\S+\.\S+$/.test(email)) {
      throw Object.assign(new Error('Name and valid email are required'), { status: 400 });
    }
    if (!ALLOWED_ROLES.includes(role)) {
      throw Object.assign(new Error('Invalid user role'), { status: 400 });
    }
    if (password.length < 8) {
      throw Object.assign(new Error('Password must be at least 8 characters'), { status: 400 });
    }

    if (await findUserByEmail(email)) {
      throw Object.assign(new Error('An account with this email already exists'), { status: 409 });
    }

    const now = new Date().toISOString();
    const newUser: User = {
      id: `usr-${randomUUID()}`,
      name,
      email,
      role,
      organizationId: input.organizationId?.trim() || undefined,
      siteId: input.siteId?.trim() || undefined,
      isActive: true
    };
    const passwordHash = await hashPassword(password);

    await records.users.save(newUser, {
      organizationId: newUser.organizationId,
      email: newUser.email,
      status: newUser.role
    });

    if (isMySqlConnected()) {
      await db.execute(
        'INSERT INTO platform_auth_users (id, email, password_hash, is_active) VALUES (?, ?, ?, 1)',
        [newUser.id, newUser.email, passwordHash]
      );
    } else {
      const state = ServerStore.getState();
      state.authCredentials.push({
        id: newUser.id,
        email: newUser.email,
        passwordHash,
        isActive: true,
        updatedAt: now
      });
      ServerStore.saveState();
    }

    await AuditLogService.log(actor, 'CREATE_USER', 'USER', newUser.id, `Provisioned ${newUser.role} user (${newUser.email})`);
    return newUser;
  }

  /**
   * Step 1 of "Forgot password": emails a 6-digit code. Always succeeds from the caller's point of
   * view, so the response never reveals whether an email address has an account.
   */
  static async requestPasswordReset(emailInput: string): Promise<void> {
    const email = emailInput.trim().toLowerCase();
    const startedAt = Date.now();
    // Every answer takes at least this long, so its timing does not reveal whether the account exists.
    const evenOut = async () => {
      const wait = RESET_MIN_RESPONSE_MS + randomInt(0, 400) - (Date.now() - startedAt);
      if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
    };

    const existing = await resetCodes.get(email);
    if (existing && Date.now() - existing.sentAt < RESET_RESEND_MS) return evenOut(); // one code per minute

    const user = await findUserByEmail(email);
    if (!user || !user.isActive || !(await hasActiveCredential(email))) return evenOut();

    const code = String(randomInt(0, 1_000_000)).padStart(6, '0');
    await resetCodes.set(email, {
      codeHash: hashResetCode(email, code),
      expiresAt: Date.now() + RESET_CODE_MINUTES * 60_000,
      attempts: 0,
      sentAt: Date.now()
    });
    // Awaited: Hostinger may pause the app as soon as the reply is sent, and an email still
    // being sent in the background would then be lost. A slow mail server is cut off after a while.
    try {
      const result = await Promise.race([
        EmailService.sendPasswordResetCode({
          to: user.email,
          name: user.name,
          code,
          minutes: RESET_CODE_MINUTES,
          category: mailCategoryFor(user)
        }),
        new Promise<never>((_, reject) => setTimeout(() => reject(new Error('SMTP timed out')), 20_000))
      ]);
      if (result?.status !== 'SENT') {
        console.error(`[Auth] Password reset code not delivered (${result?.status}${result?.error ? `: ${result.error}` : ''}).`);
        // Let the learner ask again at once instead of waiting out the resend timer.
        await resetCodes.delete(email).catch(() => undefined);
      }
    } catch (error) {
      console.error('[Auth] Could not send password reset code:', error);
      await resetCodes.delete(email).catch(() => undefined);
    }
    return evenOut();
  }

  /** Step 2 of "Forgot password": checks the code and sets the new password. */
  static async resetPassword(emailInput: string, codeInput: string, newPassword: string): Promise<void> {
    const email = emailInput.trim().toLowerCase();
    const code = codeInput.replace(/\s+/g, '');
    const invalid = () => Object.assign(new Error('This code is not valid or has expired. Please request a new code.'), { status: 400 });

    const entry = await resetCodes.takeAttempt(email);
    if (!entry) {
      await resetCodes.delete(email);
      throw invalid();
    }
    const expected = Buffer.from(entry.codeHash, 'hex');
    const actual = Buffer.from(hashResetCode(email, code), 'hex');
    if (!/^\d{6}$/.test(code) || !timingSafeEqual(expected, actual)) {
      const left = RESET_MAX_ATTEMPTS - entry.attempts;
      if (left <= 0) {
        await resetCodes.delete(email);
        throw invalid();
      }
      throw Object.assign(new Error(`That code is not correct. ${left} ${left === 1 ? 'try' : 'tries'} left.`), { status: 400 });
    }

    // Validate the new password before the code is used up.
    const passwordHash = await hashPassword(newPassword);
    const user = await findUserByEmail(email);
    if (!user || !user.isActive) {
      await resetCodes.delete(email);
      throw invalid();
    }

    await storeNewPasswordHash(email, passwordHash);
    await resetCodes.delete(email);
    user.passwordChangedAt = new Date().toISOString();
    await records.users.save(user, { organizationId: user.organizationId, email: user.email, status: user.role });
    await AuditLogService.log(user, 'PASSWORD_RESET', 'USER', user.id, 'Password reset with an emailed code');
    void EmailService.sendPasswordChangedEmail({ to: user.email, name: user.name, category: mailCategoryFor(user) }).catch((error) =>
      console.error('[Auth] Could not send password-changed notice:', error)
    );
  }

  static async logout(token: string): Promise<void> {
    const decoded = jwt.decode(token) as JwtClaims | null;
    const exp = decoded?.exp || Math.floor(Date.now() / 1000) + tokenLifetimeSeconds;
    const tokenHash = createHmac('sha256', getJwtSecret()).update(token).digest('hex');
    if (isMySqlConnected()) {
      await db.execute(
        'INSERT IGNORE INTO platform_revoked_tokens (token_hash, expires_at) VALUES (?, FROM_UNIXTIME(?))',
        [tokenHash, exp]
      );
    } else {
      revokedTokenHashes.add(tokenHash);
    }
  }
}
