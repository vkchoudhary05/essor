import { Pool, PoolConnection, RowDataPacket } from 'mysql2/promise';
import { db, isMySqlConnected } from '../config/database';
import { ServerStore, ServerState } from '../store';

export type EntityType = 'users' | 'organizations' | 'visits' | 'capas' | 'sessions' | 'certificates' | 'services' | 'courses' | 'enquiries' | 'cms' | 'audit_logs' | 'documents' | 'notifications' | 'email_logs';
type StoredRecord<T> = RowDataPacket & { id: string; payload: T; };

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function getStoreCollection(state: ServerState, entityType: EntityType): any[] {
  switch (entityType) {
    case 'users': return state.users;
    case 'organizations': return state.organizations;
    case 'visits': return state.visits;
    case 'capas': return state.capas;
    case 'sessions': return state.sessions;
    case 'certificates': return state.certificates;
    case 'services': return state.services;
    case 'courses': return state.courses;
    case 'enquiries': return state.enquiries;
    case 'audit_logs': return state.auditLogs;
    case 'documents': return state.documents;
    case 'notifications': return state.notifications;
    case 'email_logs':
      if (!Array.isArray(state.emailLogs)) state.emailLogs = [];
      return state.emailLogs;
    case 'cms': return [{ id: 'global', ...state.cms }];
  }
}

export class MySqlRecordRepository<T extends { id: string }> {
  constructor(private readonly entityType: EntityType, private readonly pool: Pool = db) {}

  async list(options: { organizationId?: string; status?: string } = {}): Promise<T[]> {
    if (!isMySqlConnected()) {
      const state = ServerStore.getState();
      let items = clone(getStoreCollection(state, this.entityType)) as any[];
      if (options.organizationId) {
        items = items.filter((item) => item.organizationId === options.organizationId || item.id === options.organizationId);
      }
      if (options.status) {
        items = items.filter((item) => item.status === options.status);
      }
      return items as T[];
    }

    const clauses = ['entity_type = ?']; const params: unknown[] = [this.entityType];
    if (options.organizationId) { clauses.push('organization_id = ?'); params.push(options.organizationId); }
    if (options.status) { clauses.push('status = ?'); params.push(options.status); }
    const [rows] = await this.pool.query<StoredRecord<T>[]>(`SELECT id, payload FROM platform_records WHERE ${clauses.join(' AND ')} ORDER BY updated_at DESC`, params);
    return rows.map((row) => typeof row.payload === 'string' ? JSON.parse(row.payload) as T : row.payload);
  }

  async find(id: string): Promise<T | undefined> {
    if (!isMySqlConnected()) {
      const state = ServerStore.getState();
      const found = getStoreCollection(state, this.entityType).find((item: any) => item.id === id);
      return found ? clone(found) as T : undefined;
    }

    const [rows] = await this.pool.execute<StoredRecord<T>[]>('SELECT id, payload FROM platform_records WHERE entity_type = ? AND id = ?', [this.entityType, id]);
    const row = rows[0];
    return row ? (typeof row.payload === 'string' ? JSON.parse(row.payload) as T : row.payload) : undefined;
  }

  /**
   * Finds records whose top-level JSON field equals a value (case-insensitive).
   * In MySQL the filter runs in the database, so the whole collection is never loaded.
   * Field names are restricted to identifiers because they are interpolated into a JSON path.
   */
  async findByField(field: string, value: string, limit = 1): Promise<T[]> {
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(field)) throw new Error('Invalid field name');
    const needle = String(value).trim().toLowerCase();
    if (!isMySqlConnected()) {
      const state = ServerStore.getState();
      return clone(getStoreCollection(state, this.entityType)
        .filter((item: any) => String(item?.[field] ?? '').trim().toLowerCase() === needle)
        .slice(0, limit)) as T[];
    }
    const [rows] = await this.pool.query<StoredRecord<T>[]>(
      `SELECT id, payload FROM platform_records WHERE entity_type = ? AND LOWER(JSON_UNQUOTE(JSON_EXTRACT(payload, '$.${field}'))) = ? ORDER BY updated_at DESC LIMIT ?`,
      [this.entityType, needle, Math.max(1, Math.floor(limit))]
    );
    return rows.map((row) => typeof row.payload === 'string' ? JSON.parse(row.payload) as T : row.payload);
  }

  async save(value: T, meta: { organizationId?: string; email?: string; status?: string } = {}, connection?: PoolConnection): Promise<T> {
    if (!isMySqlConnected()) {
      const state = ServerStore.getState();
      if (this.entityType === 'cms') {
        const { id: _ignored, ...cmsContent } = value as any;
        state.cms = { ...state.cms, ...cmsContent };
        ServerStore.saveState();
        return clone(value);
      }
      const list = getStoreCollection(state, this.entityType);
      const idx = list.findIndex((item: any) => item.id === value.id);
      const copy = clone(value);
      if (idx >= 0) {
        list[idx] = copy;
      } else {
        list.unshift(copy);
      }
      ServerStore.saveState();
      return copy;
    }

    const client = connection || this.pool;
    await client.execute(`INSERT INTO platform_records (entity_type, id, organization_id, email, status, payload)
      VALUES (?, ?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE organization_id = VALUES(organization_id), email = VALUES(email), status = VALUES(status), payload = VALUES(payload), updated_at = CURRENT_TIMESTAMP`,
      [this.entityType, value.id, meta.organizationId || null, meta.email || null, meta.status || null, JSON.stringify(value)]);
    return value;
  }

  async remove(id: string): Promise<boolean> {
    if (!isMySqlConnected()) {
      if (this.entityType === 'cms') return false;
      const state = ServerStore.getState();
      const list = getStoreCollection(state, this.entityType);
      const idx = list.findIndex((item: any) => item.id === id);
      if (idx < 0) return false;
      list.splice(idx, 1);
      ServerStore.saveState();
      return true;
    }

    const [result] = await this.pool.execute('DELETE FROM platform_records WHERE entity_type = ? AND id = ?', [this.entityType, id]) as any;
    return result.affectedRows > 0;
  }
}

export const records = {
  users: new MySqlRecordRepository<any>('users'),
  organizations: new MySqlRecordRepository<any>('organizations'),
  visits: new MySqlRecordRepository<any>('visits'),
  capas: new MySqlRecordRepository<any>('capas'),
  sessions: new MySqlRecordRepository<any>('sessions'),
  certificates: new MySqlRecordRepository<any>('certificates'),
  services: new MySqlRecordRepository<any>('services'),
  courses: new MySqlRecordRepository<any>('courses'),
  enquiries: new MySqlRecordRepository<any>('enquiries'),
  cms: new MySqlRecordRepository<any>('cms'),
  auditLogs: new MySqlRecordRepository<any>('audit_logs'),
  documents: new MySqlRecordRepository<any>('documents'),
  notifications: new MySqlRecordRepository<any>('notifications'),
  emailLogs: new MySqlRecordRepository<any>('email_logs')
};
