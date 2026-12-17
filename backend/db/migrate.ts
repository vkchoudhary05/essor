import 'dotenv/config';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { db, isMySqlConnected, testDatabase } from '../config/database';

const migrationsDirectory = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  'migrations'
);

/**
 * MySQL errors that mean "this change is already in place". MySQL commits DDL
 * implicitly, so a migration that failed half-way cannot be rolled back; tolerating
 * these lets the same migration be re-run safely after the cause is fixed.
 */
const ALREADY_APPLIED_ERRORS = new Set([
  'ER_TABLE_EXISTS_ERROR', // 1050
  'ER_DUP_FIELDNAME', // 1060
  'ER_DUP_KEYNAME', // 1061
  'ER_FK_DUP_NAME', // 1826
  'ER_MULTIPLE_PRI_KEY' // 1068
]);

/**
 * Splits a SQL script into statements on semicolons that are outside of
 * string literals, quoted identifiers and comments.
 */
export function splitSqlStatements(sql: string): string[] {
  const statements: string[] = [];
  let current = '';
  let quote: "'" | '"' | '`' | null = null;
  let i = 0;

  while (i < sql.length) {
    const char = sql[i];
    const next = sql[i + 1];

    if (quote) {
      current += char;
      if (char === '\\' && quote !== '`' && i + 1 < sql.length) {
        current += next;
        i += 2;
        continue;
      }
      if (char === quote) {
        if (next === quote) {
          current += next; // escaped by doubling
          i += 2;
          continue;
        }
        quote = null;
      }
      i += 1;
      continue;
    }

    if (char === '-' && next === '-') {
      const end = sql.indexOf('\n', i);
      i = end === -1 ? sql.length : end + 1;
      current += '\n';
      continue;
    }
    if (char === '#') {
      const end = sql.indexOf('\n', i);
      i = end === -1 ? sql.length : end + 1;
      current += '\n';
      continue;
    }
    if (char === '/' && next === '*') {
      const end = sql.indexOf('*/', i + 2);
      i = end === -1 ? sql.length : end + 2;
      current += ' ';
      continue;
    }
    if (char === "'" || char === '"' || char === '`') {
      quote = char;
      current += char;
      i += 1;
      continue;
    }
    if (char === ';') {
      if (current.trim()) statements.push(current.trim());
      current = '';
      i += 1;
      continue;
    }
    current += char;
    i += 1;
  }

  if (current.trim()) statements.push(current.trim());
  return statements;
}

/** Applies, in order, every *.sql migration that is not yet recorded in schema_migrations. */
export async function runMigrations(): Promise<void> {
  if (!isMySqlConnected()) {
    return;
  }
  await db.query(`CREATE TABLE IF NOT EXISTS schema_migrations (
    version VARCHAR(128) NOT NULL PRIMARY KEY,
    applied_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`);
  const files = (await fs.readdir(migrationsDirectory)).filter((file) => file.endsWith('.sql')).sort();
  for (const file of files) {
    const [applied] = await db.execute('SELECT version FROM schema_migrations WHERE version = ?', [file]);
    if (Array.isArray(applied) && applied.length) continue;
    const sql = await fs.readFile(path.join(migrationsDirectory, file), 'utf8');
    const connection = await db.getConnection();
    try {
      for (const statement of splitSqlStatements(sql)) {
        try {
          await connection.query(statement);
        } catch (error: any) {
          if (ALREADY_APPLIED_ERRORS.has(error?.code)) {
            console.warn(`[migration] ${file}: skipped a change that is already applied (${error.code})`);
            continue;
          }
          throw error;
        }
      }
      await connection.execute('INSERT INTO schema_migrations (version) VALUES (?)', [file]);
      console.log(`[migration] applied ${file}`);
    } catch (error) {
      console.error(`[migration] ${file} failed; fix the cause and restart to retry it.`);
      throw error;
    } finally {
      connection.release();
    }
  }
}

/** All migration files in order, for the admin "schema SQL" download. */
export async function readMigrationScripts(): Promise<string> {
  const files = (await fs.readdir(migrationsDirectory)).filter((file) => file.endsWith('.sql')).sort();
  const parts = await Promise.all(
    files.map(async (file) => `-- ===== ${file} =====\n${await fs.readFile(path.join(migrationsDirectory, file), 'utf8')}`)
  );
  return [
    '-- ESSOR platform schema: the migrations the server applies automatically at startup.',
    '-- Safe to re-run: every statement is additive (CREATE TABLE IF NOT EXISTS / ADD COLUMN).',
    '',
    ...parts
  ].join('\n');
}

const invokedDirectly = process.argv[1]?.replace(/\\/g, '/').endsWith('/db/migrate.ts');
if (invokedDirectly) {
  testDatabase()
    .then(() => runMigrations())
    .then(() => db.end())
    .catch(async (error) => {
      console.error('[migration] failed', error);
      await db.end();
      process.exitCode = 1;
    });
}
