import 'dotenv/config';
import { randomUUID } from 'crypto';
import { db, testDatabase } from '../config/database';
import { records } from '../repositories/mysql-record.repository';
import { hashPassword } from '../services/auth.service';
import { User } from '../types';

/**
 * One-time local/CI provisioning utility. It intentionally accepts credentials
 * only through environment variables and never seeds a default password.
 */
async function bootstrap(): Promise<void> {
  if (!(await testDatabase())) throw new Error('MySQL is not reachable. Set DB_HOST, DB_USER, DB_PASSWORD and DB_NAME first.');
  const email = process.env.BOOTSTRAP_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.BOOTSTRAP_ADMIN_PASSWORD;
  const name = process.env.BOOTSTRAP_ADMIN_NAME?.trim() || 'Platform Administrator';
  if (!email || !/^\S+@\S+\.\S+$/.test(email) || !password) throw new Error('Set BOOTSTRAP_ADMIN_EMAIL and BOOTSTRAP_ADMIN_PASSWORD (12+ characters).');
  const [existing] = await db.execute<any[]>('SELECT id FROM platform_auth_users WHERE email = ?', [email]);
  if (existing.length) throw new Error('An account with this email already exists; bootstrap is intentionally non-destructive.');
  const id = `usr-${randomUUID()}`;
  const user: User = { id, name, email, role: 'SUPER_ADMIN', isActive: true };
  await db.getConnection().then(async (connection) => {
    try {
      await connection.beginTransaction();
      await connection.execute('INSERT INTO platform_auth_users (id, email, password_hash, is_active) VALUES (?, ?, ?, 1)', [id, email, await hashPassword(password)]);
      await records.users.save(user, { email, status: user.role }, connection);
      await connection.commit();
    } catch (error) { await connection.rollback(); throw error; } finally { connection.release(); }
  });
  console.log(`Bootstrapped SUPER_ADMIN ${email}. Remove BOOTSTRAP_ADMIN_PASSWORD from the environment now.`);
}

bootstrap().then(() => db.end()).catch(async (error) => { console.error('[bootstrap-admin] failed', error); await db.end(); process.exitCode = 1; });
