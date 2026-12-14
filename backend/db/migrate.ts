import 'dotenv/config';
import fs from 'fs/promises';
import path from 'path';
import { db, isMySqlConnected } from '../config/database';

export async function runMigrations(): Promise<void> {
  if (!isMySqlConnected()) {
    return;
  }
  await db.query(`CREATE TABLE IF NOT EXISTS schema_migrations (
    version VARCHAR(128) NOT NULL PRIMARY KEY,
    applied_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`);
  const directory = path.join(process.cwd(), 'db', 'migrations');
  const files = (await fs.readdir(directory)).filter((file) => file.endsWith('.sql')).sort();
  for (const file of files) {
    const [applied] = await db.execute('SELECT version FROM schema_migrations WHERE version = ?', [file]);
    if (Array.isArray(applied) && applied.length) continue;
    const sql = await fs.readFile(path.join(directory, file), 'utf8');
    const connection = await db.getConnection();
    try {
      await connection.beginTransaction();
      for (const statement of sql.split(';').map((item) => item.trim()).filter(Boolean)) await connection.query(statement);
      await connection.execute('INSERT INTO schema_migrations (version) VALUES (?)', [file]);
      await connection.commit();
      console.log(`[migration] applied ${file}`);
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }
}

const invokedDirectly = process.argv[1]?.replace(/\\/g, '/').endsWith('/db/migrate.ts');
if (invokedDirectly) {
  runMigrations().then(() => db.end()).catch(async (error) => { console.error('[migration] failed', error); await db.end(); process.exitCode = 1; });
}
