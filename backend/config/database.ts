import mysql, { PoolOptions } from 'mysql2/promise';

const requiredDatabaseVariables = ['DB_HOST', 'DB_USER', 'DB_NAME'] as const;

function databaseOptions(): PoolOptions {
  const missing = requiredDatabaseVariables.filter((key) => !process.env[key]);
  if (missing.length > 0) {
    throw new Error(`Database configuration is incomplete: ${missing.join(', ')} must be set.`);
  }

  const useTls = process.env.DB_SSL === 'true';
  if (process.env.NODE_ENV === 'production' && !useTls) {
    throw new Error('DB_SSL=true is required in production.');
  }

  return {
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    // Do not disable certificate validation. Supply DB_SSL_CA when the host
    // uses a private CA; mysql2 will otherwise use the system trust store.
    ...(useTls ? { ssl: { rejectUnauthorized: true, ...(process.env.DB_SSL_CA ? { ca: process.env.DB_SSL_CA } : {}) } } : {}),
    waitForConnections: true,
    connectionLimit: Number(process.env.DB_CONNECTION_LIMIT || 10),
    queueLimit: 0,
    enableKeepAlive: true,
    keepAliveInitialDelay: 10_000,
    connectTimeout: Number(process.env.DB_CONNECT_TIMEOUT_MS || 10_000)
  };
}

export const db = mysql.createPool(databaseOptions());

export async function testDatabase() {
  const connection = await db.getConnection();

  try {
    await connection.query('SELECT 1');
    console.log('[ESSOR Platform] MySQL connected successfully');
  } finally {
    connection.release();
  }
}
