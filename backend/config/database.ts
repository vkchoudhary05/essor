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

if (hasDatabaseConfig()) {
  try {
    pool = mysql.createPool(databaseOptions());
  } catch (err) {
    console.warn('[AI Studio] MySQL pool creation failed — using local store fallback:', err);
    pool = null;
  }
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
    console.warn('[AI Studio] DB credentials not configured — using in-memory/file store mock');
    return false;
  }

  try {
    const connection = await pool.getConnection();
    try {
      await connection.query('SELECT 1');
      mysqlConnected = true;
      console.log('[ESSOR Platform] MySQL connected successfully');
      return true;
    } finally {
      connection.release();
    }
  } catch (err: any) {
    mysqlConnected = false;
    console.warn(`[AI Studio] MySQL unavailable (${err?.message || err}) — falling back to in-memory/file store mock`);
    return false;
  }
}
