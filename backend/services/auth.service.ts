import jwt from 'jsonwebtoken';
import { createHmac, randomBytes, randomUUID, scrypt as scryptCallback, timingSafeEqual } from 'crypto';
import { promisify } from 'util';
import { db, isMySqlConnected } from '../config/database';
import { records } from '../repositories/mysql-record.repository';
import { ServerStore } from '../store';
import { AuditLogService } from './auditLog.service';
import { User, UserRole } from '../types';

const scrypt = promisify(scryptCallback);
const tokenLifetimeSeconds = Number(process.env.AUTH_TOKEN_TTL_SECONDS || 60 * 60 * 8);
const fallbackSecret = randomBytes(32).toString('hex');
const revokedTokenHashes = new Set<string>();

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

const getJwtSecret = (): string => {
  const value = process.env.JWT_SECRET?.trim() || process.env.AUTH_TOKEN_SECRET?.trim();
  if (value && value.length >= 16) return value;
  return fallbackSecret;
};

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
  return user?.isActive ? user : undefined;
}

async function hasInitializedCredentials(): Promise<boolean> {
  if (process.env.ADMIN_PASSCODE?.trim() || process.env.BOOTSTRAP_ADMIN_PASSWORD?.trim()) {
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
    const users = (await records.users.list()) as User[];
    const primaryAdmin = users.find((u) => u.role === 'SUPER_ADMIN') || users[0];
    const initialized = await hasInitializedCredentials();
    return {
      requiresSetup: !initialized,
      defaultAdminEmail: primaryAdmin?.email || 'iamvivekbaliyan07@gmail.com',
      defaultAdminName: primaryAdmin?.name || 'Vivek Baliyan'
    };
  }

  static async setupAdmin(input: {
    name?: string;
    email?: string;
    password: string;
  }): Promise<{ user: User; token: string }> {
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

    const users = (await records.users.list()) as User[];
    const existingSuperAdmin = users.find((u) => u.role === 'SUPER_ADMIN');
    const targetEmail = (input.email?.trim() || existingSuperAdmin?.email || 'iamvivekbaliyan07@gmail.com').toLowerCase();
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

  static async login(email: string, password: string): Promise<{ user: User; token: string }> {
    const normalizedEmail = email.trim().toLowerCase();
    const envPasscode = process.env.ADMIN_PASSCODE?.trim() || process.env.BOOTSTRAP_ADMIN_PASSWORD?.trim();

    if (envPasscode && safeEqualStrings(password, envPasscode)) {
      const users = (await records.users.list()) as User[];
      const adminUser = users.find(
        (u) => u.email.toLowerCase() === normalizedEmail && u.isActive && ['SUPER_ADMIN', 'ADMIN'].includes(u.role)
      );
      if (adminUser) {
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

    user.lastLoginAt = new Date().toISOString();
    await records.users.save(user, {
      organizationId: user.organizationId,
      email: user.email,
      status: user.role
    });
    await AuditLogService.log(user, 'LOGIN', 'USER', user.id, `Signed in via JWT (${user.role})`);
    return { user, token: issueToken(user) };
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

    const users = (await records.users.list()) as User[];
    if (users.some((u) => u.email.toLowerCase() === email)) {
      throw Object.assign(new Error('An account with this email already exists. Please sign in instead.'), { status: 409 });
    }

    const now = new Date().toISOString();
    let organizationId: string | undefined;

    if (portalType === 'COMPANY' && organizationName) {
      const existingOrgs = (await records.organizations.list()) as Array<{ id: string; legalName: string }>;
      const matchedOrg = existingOrgs.find((o) => o.legalName.toLowerCase() === organizationName.toLowerCase());
      if (matchedOrg) {
        organizationId = matchedOrg.id;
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

    const users = (await records.users.list()) as User[];
    if (users.some((u) => u.email.toLowerCase() === email)) {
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
