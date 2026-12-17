import mysql, { Pool, PoolConnection, PoolOptions } from 'mysql2/promise';

const requiredDatabaseVariables = ['DB_HOST', 'DB_USER', 'DB_NAME'] as const;

let pool: Pool | null = null;
let mysqlConnected = false;

function hasDatabaseConfig(): boolean {
  return requiredDatabaseVariables.every((key) => Boolean(process.env[key]));
}

function databaseOptions(): PoolOptions {
  const useTls = process.env.DB_SSL === 'true';
  return {
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    ...(useTls
      ? {
          ssl: {
            rejectUnauthorized: true,
            ...(process.env.DB_SSL_CA ? { ca: process.env.DB_SSL_CA } : {})
          }
        }
      : {}),
    waitForConnections: true,
    connectionLimit: Number(process.env.DB_CONNECTION_LIMIT || 10),
    queueLimit: 0,
    enableKeepAlive: true,
    keepAliveInitialDelay: 10_000,
    connectTimeout: Number(process.env.DB_CONNECT_TIMEOUT_MS || 10_000)
  };
}

function createPoolIfConfigured(): void {
  if (pool || !hasDatabaseConfig()) return;
  try {
    pool = mysql.createPool(databaseOptions());
  } catch (err) {
    console.warn('[ESSOR Platform] MySQL pool creation failed — using local store fallback:', err);
    pool = null;
  }
}

createPoolIfConfigured();

/** Database settings that are safe to show to administrators (never the password). */
export function getDatabaseConfigSummary(): { isConfigured: boolean; host?: string; database?: string; user?: string } {
  return {
    isConfigured: hasDatabaseConfig(),
    host: process.env.DB_HOST ? `${process.env.DB_HOST}:${process.env.DB_PORT || '3306'}` : undefined,
    database: process.env.DB_NAME,
    user: process.env.DB_USER
  };
}

let lastDatabaseError: string | null = null;
export function getLastDatabaseError(): string | null {
  return lastDatabaseError;
}

/** Re-checks the connection (creating the pool if credentials were added since startup). */
export async function reconnectDatabase(): Promise<boolean> {
  createPoolIfConfigured();
  return testDatabase();
}

const mockConnection = {
  beginTransaction: async () => {},
  commit: async () => {},
  rollback: async () => {},
  release: () => {},
  query: async () => [[]],
  execute: async () => [[]]
} as unknown as PoolConnection;

export const db = {
  query: (sql: string, params?: any[]): Promise<any> => {
    if (!pool || !mysqlConnected) return Promise.resolve([[]]);
    return pool.query(sql, params);
  },
  execute: (sql: string, params?: any[]): Promise<any> => {
    if (!pool || !mysqlConnected) return Promise.resolve([[]]);
    return pool.execute(sql, params);
  },
  getConnection: async (): Promise<PoolConnection> => {
    if (!pool || !mysqlConnected) return mockConnection;
    return pool.getConnection();
  },
  end: async (): Promise<void> => {
    if (pool) await pool.end();
  }
} as unknown as Pool;

export function isMySqlConnected(): boolean {
  return mysqlConnected;
}

export async function testDatabase(): Promise<boolean> {
  if (!pool) {
    mysqlConnected = false;
    lastDatabaseError = 'Hostinger MySQL environment variables (DB_HOST, DB_USER, DB_NAME) are not configured.';
    console.warn('[ESSOR Platform] DB credentials not configured — using the local JSON file store');
    return false;
  }

  try {
    const connection = await pool.getConnection();
    try {
      await connection.query('SELECT 1');
      mysqlConnected = true;
      lastDatabaseError = null;
      console.log('[ESSOR Platform] MySQL connected successfully');
      return true;
    } finally {
      connection.release();
    }
  } catch (err: any) {
    mysqlConnected = false;
    lastDatabaseError = err?.message || String(err);
    console.warn(`[ESSOR Platform] MySQL unavailable (${lastDatabaseError}) — falling back to the local JSON file store`);
    // Make the fallback impossible to miss: data saved to MySQL (bookings, certificates,
    // users) is NOT visible while running on the local file store.
    console.warn(
      '\n================================================================\n' +
      '  WARNING: DB_HOST/DB_USER/DB_NAME are set but MySQL refused the\n' +
      '  connection. The site is running on the LOCAL file store\n' +
      '  (backend/.data/essor_store.json). Students, bookings and\n' +
      '  certificates saved in MySQL will NOT appear until MySQL works.\n' +
      '  Check DB_PASSWORD and (on Hostinger) Remote MySQL access for\n' +
      '  this computer\'s IP address.\n' +
      '================================================================\n'
    );
    return false;
  }
}
