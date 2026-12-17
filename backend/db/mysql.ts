import mysql from 'mysql2/promise';
import {
  db,
  getDatabaseConfigSummary,
  getLastDatabaseError,
  isMySqlConnected,
  reconnectDatabase
} from '../config/database';
import { runMigrations } from './migrate';

export interface DatabaseStatus {
  isConfigured: boolean;
  isConnected: boolean;
  engine: 'mysql' | 'local_store';
  host?: string;
  database?: string;
  user?: string;
  tables?: string[];
  message: string;
  lastChecked: string;
}

/**
 * Administrative helpers for the database screen.
 *
 * This used to open its own second connection pool and create tables at import time,
 * racing the migrations. It now shares the application's single pool from
 * config/database.ts, and the schema is owned exclusively by db/migrations.
 */
class MySQLManager {
  /** Re-attempts the connection with the current environment and applies pending migrations. */
  public async initPool(): Promise<boolean> {
    const ok = await reconnectDatabase();
    if (ok) await runMigrations();
    return ok;
  }

  public async getStatus(): Promise<DatabaseStatus> {
    const summary = getDatabaseConfigSummary();
    const connected = isMySqlConnected();

    let tables: string[] = [];
    if (connected) {
      try {
        const [rows]: any = await db.query('SHOW TABLES');
        tables = rows.map((r: any) => Object.values(r)[0] as string);
      } catch {
        // Status is best-effort.
      }
    }

    return {
      isConfigured: summary.isConfigured,
      isConnected: connected,
      engine: connected ? 'mysql' : 'local_store',
      host: summary.host,
      database: summary.database,
      user: summary.user,
      tables,
      message: connected
        ? `Fully connected and active on Hostinger database '${summary.database}' (${tables.length} tables found).`
        : summary.isConfigured
        ? `Configured but unable to connect: ${getLastDatabaseError() || 'Connection failed'}`
        : 'Running on file-based JSON storage (.data/essor_store.json). Configure Hostinger credentials in .env to switch to MySQL.',
      lastChecked: new Date().toISOString()
    };
  }

  /** Tests connection with arbitrary credentials without modifying server state. */
  public async testCredentials(config: {
    host: string;
    port?: number;
    user: string;
    password?: string;
    database: string;
  }): Promise<{ success: boolean; message: string; tablesCount?: number }> {
    try {
      const testConn = await mysql.createConnection({
        host: config.host,
        port: config.port || 3306,
        user: config.user,
        password: config.password || '',
        database: config.database,
        connectTimeout: 7000
      });

      await testConn.ping();
      const [rows]: any = await testConn.query('SHOW TABLES');
      await testConn.end();

      return {
        success: true,
        message: `Success! Connected to database '${config.database}' on Hostinger (${rows.length} existing tables).`,
        tablesCount: rows.length
      };
    } catch (err: any) {
      return {
        success: false,
        message: err.message || 'Connection failed. Please check host, user, password, and Remote MySQL access.'
      };
    }
  }

  /** Executes a parameterized query on the shared pool. */
  public async query(sql: string, params: any[] = []): Promise<any> {
    if (!isMySqlConnected()) {
      throw new Error('MySQL is not connected.');
    }
    return db.query(sql, params);
  }

  public getConnected(): boolean {
    return isMySqlConnected();
  }
}

export const dbManager = new MySQLManager();
