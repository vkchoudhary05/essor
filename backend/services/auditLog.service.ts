import { randomUUID } from 'crypto';
import { records } from '../repositories/mysql-record.repository';
import { AuditLog, User } from '../types';
export class AuditLogService {
  static async getLogs(): Promise<AuditLog[]> { return records.auditLogs.list(); }
  static async log(actor: User, action: string, entityType: AuditLog['entityType'], entityId: string, summary: string): Promise<void> {
    const entry: AuditLog = { id: `log-${randomUUID()}`, actorName: actor.name, actorEmail: actor.email, action, entityType, entityId, summary, timestamp: new Date().toISOString() };
    await records.auditLogs.save(entry, { email: actor.email, status: entityType });
  }
}
