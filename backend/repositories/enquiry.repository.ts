import { Pool, RowDataPacket } from 'mysql2/promise';
import { db, isMySqlConnected } from '../config/database';
import { ServerStore } from '../store';
import { Enquiry, EnquiryNote, EnquiryStatusHistory } from '../types';

type EnquiryRow = RowDataPacket & {
  id: string; reference_number: string; name: string; email: string; phone: string;
  company_name: string; industry: string | null; service_id: string | null;
  service_type: string; audit_standard: string | null; preferred_contact_method: 'EMAIL' | 'PHONE' | 'EITHER';
  message: string; status: Enquiry['status']; assigned_to: string | null; source_page: string;
  privacy_acknowledged: number; created_at: Date | string; updated_at: Date | string;
};
type NoteRow = RowDataPacket & { id: string; enquiry_id: string; author_name: string; author_email: string; note: string; created_at: Date | string; };
type HistoryRow = RowDataPacket & { id: string; enquiry_id: string; previous_status: Enquiry['status']; new_status: Enquiry['status']; changed_by_name: string; changed_by_email: string; reason: string | null; created_at: Date | string; };

const iso = (value: Date | string): string => value instanceof Date ? value.toISOString() : new Date(value).toISOString();

export class EnquiryRepository {
  constructor(private readonly pool: Pool = db) {}

  async list(): Promise<Enquiry[]> {
    if (!isMySqlConnected()) {
      return JSON.parse(JSON.stringify(ServerStore.getState().enquiries)) as Enquiry[];
    }
    const [rows] = await this.pool.query<EnquiryRow[]>('SELECT * FROM enquiries ORDER BY updated_at DESC');
    return Promise.all(rows.map((row) => this.hydrate(row)));
  }

  async find(id: string): Promise<Enquiry | undefined> {
    if (!isMySqlConnected()) {
      const found = ServerStore.getState().enquiries.find((e) => e.id === id);
      return found ? (JSON.parse(JSON.stringify(found)) as Enquiry) : undefined;
    }
    const [rows] = await this.pool.execute<EnquiryRow[]>('SELECT * FROM enquiries WHERE id = ?', [id]);
    return rows[0] ? this.hydrate(rows[0]) : undefined;
  }

  async count(): Promise<number> {
    if (!isMySqlConnected()) {
      return ServerStore.getState().enquiries.length;
    }
    const [rows] = await this.pool.query<(RowDataPacket & { total: number })[]>('SELECT COUNT(*) AS total FROM enquiries');
    return rows[0]?.total || 0;
  }

  async save(enquiry: Enquiry): Promise<Enquiry> {
    if (!isMySqlConnected()) {
      const list = ServerStore.getState().enquiries;
      const idx = list.findIndex((e) => e.id === enquiry.id);
      const copy = JSON.parse(JSON.stringify(enquiry)) as Enquiry;
      if (idx >= 0) {
        list[idx] = copy;
      } else {
        list.unshift(copy);
      }
      ServerStore.saveState();
      return copy;
    }
    await this.pool.execute(`INSERT INTO enquiries (
      id, reference_number, name, company_name, email, phone, service_type, industry,
      service_id, audit_standard, preferred_contact_method, message, status, assigned_to,
      source_page, privacy_acknowledged, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON DUPLICATE KEY UPDATE reference_number = VALUES(reference_number), name = VALUES(name),
      company_name = VALUES(company_name), email = VALUES(email), phone = VALUES(phone),
      service_type = VALUES(service_type), industry = VALUES(industry), service_id = VALUES(service_id),
      audit_standard = VALUES(audit_standard), preferred_contact_method = VALUES(preferred_contact_method),
      message = VALUES(message), status = VALUES(status), assigned_to = VALUES(assigned_to),
      source_page = VALUES(source_page), privacy_acknowledged = VALUES(privacy_acknowledged),
      updated_at = VALUES(updated_at)`, [
      enquiry.id, enquiry.referenceNumber, enquiry.name, enquiry.companyName, enquiry.email,
      enquiry.phone || '', enquiry.serviceTitle || 'General Compliance Advisory', enquiry.industry || null,
      enquiry.serviceId || null, enquiry.auditStandard || null, enquiry.preferredContactMethod,
      enquiry.message, enquiry.status, enquiry.assignedTo || null, enquiry.sourcePage,
      enquiry.privacyAcknowledged ? 1 : 0, enquiry.createdAt, enquiry.updatedAt
    ]);

    await Promise.all(enquiry.notes.map((note) => this.saveNote(note)));
    await Promise.all(enquiry.statusHistory.map((history) => this.saveStatusHistory(history)));
    return enquiry;
  }

  private async hydrate(row: EnquiryRow): Promise<Enquiry> {
    const [notes, history] = await Promise.all([
      this.pool.execute<NoteRow[]>('SELECT * FROM enquiry_notes WHERE enquiry_id = ? ORDER BY created_at DESC', [row.id]),
      this.pool.execute<HistoryRow[]>('SELECT * FROM enquiry_status_history WHERE enquiry_id = ? ORDER BY created_at DESC', [row.id])
    ]);
    return {
      id: row.id, referenceNumber: row.reference_number, name: row.name, email: row.email,
      phone: row.phone || undefined, companyName: row.company_name, industry: row.industry || undefined,
      serviceId: row.service_id || undefined, serviceTitle: row.service_type || undefined,
      auditStandard: row.audit_standard || undefined, preferredContactMethod: row.preferred_contact_method,
      message: row.message, status: row.status, assignedTo: row.assigned_to || undefined,
      sourcePage: row.source_page, privacyAcknowledged: Boolean(row.privacy_acknowledged),
      notes: notes[0].map((note) => this.toNote(note)),
      statusHistory: history[0].map((entry) => this.toHistory(entry)),
      createdAt: iso(row.created_at), updatedAt: iso(row.updated_at)
    };
  }

  private async saveNote(note: EnquiryNote): Promise<void> {
    await this.pool.execute('INSERT IGNORE INTO enquiry_notes (id, enquiry_id, author_name, author_email, note, created_at) VALUES (?, ?, ?, ?, ?, ?)', [note.id, note.enquiryId, note.authorName, note.authorEmail, note.note, note.createdAt]);
  }

  private async saveStatusHistory(entry: EnquiryStatusHistory): Promise<void> {
    await this.pool.execute('INSERT IGNORE INTO enquiry_status_history (id, enquiry_id, previous_status, new_status, changed_by_name, changed_by_email, reason, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', [entry.id, entry.enquiryId, entry.previousStatus, entry.newStatus, entry.changedByName, entry.changedByEmail, entry.reason || null, entry.createdAt]);
  }

  private toNote(row: NoteRow): EnquiryNote { return { id: row.id, enquiryId: row.enquiry_id, authorName: row.author_name, authorEmail: row.author_email, note: row.note, createdAt: iso(row.created_at) }; }
  private toHistory(row: HistoryRow): EnquiryStatusHistory { return { id: row.id, enquiryId: row.enquiry_id, previousStatus: row.previous_status, newStatus: row.new_status, changedByName: row.changed_by_name, changedByEmail: row.changed_by_email, reason: row.reason || undefined, createdAt: iso(row.created_at) }; }
}

export const enquiries = new EnquiryRepository();
