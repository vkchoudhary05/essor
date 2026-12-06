import { Pool, PoolConnection, RowDataPacket } from 'mysql2/promise';
import { db } from '../config/database';

export type EntityType = 'users' | 'organizations' | 'visits' | 'capas' | 'sessions' | 'certificates' | 'services' | 'courses' | 'enquiries' | 'cms' | 'audit_logs' | 'documents' | 'notifications';
type StoredRecord<T> = RowDataPacket & { id: string; payload: T; };

export class MySqlRecordRepository<T extends { id: string }> {
  constructor(private readonly entityType: EntityType, private readonly pool: Pool = db) {}

  async list(options: { organizationId?: string; status?: string } = {}): Promise<T[]> {
    const clauses = ['entity_type = ?']; const params: unknown[] = [this.entityType];
    if (options.organizationId) { clauses.push('organization_id = ?'); params.push(options.organizationId); }
    if (options.status) { clauses.push('status = ?'); params.push(options.status); }
    const [rows] = await this.pool.query<StoredRecord<T>[]>(`SELECT id, payload FROM platform_records WHERE ${clauses.join(' AND ')} ORDER BY updated_at DESC`, params);
    return rows.map((row) => typeof row.payload === 'string' ? JSON.parse(row.payload) as T : row.payload);
  }

  async find(id: string): Promise<T | undefined> {
    const [rows] = await this.pool.execute<StoredRecord<T>[]>('SELECT id, payload FROM platform_records WHERE entity_type = ? AND id = ?', [this.entityType, id]);
    const row = rows[0];
    return row ? (typeof row.payload === 'string' ? JSON.parse(row.payload) as T : row.payload) : undefined;
  }

  async save(value: T, meta: { organizationId?: string; email?: string; status?: string } = {}, connection?: PoolConnection): Promise<T> {
    const client = connection || this.pool;
    await client.execute(`INSERT INTO platform_records (entity_type, id, organization_id, email, status, payload)
      VALUES (?, ?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE organization_id = VALUES(organization_id), email = VALUES(email), status = VALUES(status), payload = VALUES(payload), updated_at = CURRENT_TIMESTAMP`,
      [this.entityType, value.id, meta.organizationId || null, meta.email || null, meta.status || null, JSON.stringify(value)]);
    return value;
  }

  async remove(id: string): Promise<boolean> {
    const [result] = await this.pool.execute('DELETE FROM platform_records WHERE entity_type = ? AND id = ?', [this.entityType, id]) as any;
    return result.affectedRows > 0;
  }
}

export const records = {
  users: new MySqlRecordRepository<any>('users'), organizations: new MySqlRecordRepository<any>('organizations'),
  visits: new MySqlRecordRepository<any>('visits'), capas: new MySqlRecordRepository<any>('capas'),
  sessions: new MySqlRecordRepository<any>('sessions'), certificates: new MySqlRecordRepository<any>('certificates'),
  services: new MySqlRecordRepository<any>('services'), courses: new MySqlRecordRepository<any>('courses'),
  enquiries: new MySqlRecordRepository<any>('enquiries'), cms: new MySqlRecordRepository<any>('cms'), auditLogs: new MySqlRecordRepository<any>('audit_logs')
};
