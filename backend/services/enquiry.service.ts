import { randomUUID } from 'crypto';
import { enquiries } from '../repositories/enquiry.repository';
import { AuditLogService } from './auditLog.service';
import { Enquiry, EnquiryStatus, User } from '../types';

const statuses: EnquiryStatus[] = ['NEW', 'CONTACTED', 'QUALIFIED', 'PROPOSAL_SENT', 'CONVERTED', 'CLOSED', 'SPAM'];
export class EnquiryService {
  static getAllEnquiries(): Promise<Enquiry[]> { return enquiries.list(); }
  static async createEnquiry(payload: Partial<Enquiry>): Promise<{ enquiry: Enquiry; referenceNumber: string }> {
    if (!payload.name?.trim() || !payload.companyName?.trim() || !payload.message?.trim() || !payload.privacyAcknowledged || !payload.email || !/^\S+@\S+\.\S+$/.test(payload.email)) throw Object.assign(new Error('Name, company, valid email, message, and privacy acknowledgement are required'), { status: 400 });
    const id = `enq-${randomUUID()}`; const now = new Date().toISOString(); const count = await enquiries.count() + 1; const referenceNumber = `ECS-${new Date().getFullYear()}-${String(count).padStart(4, '0')}`;
    const enquiry: Enquiry = { id, referenceNumber, name: payload.name.trim(), email: payload.email.trim().toLowerCase(), phone: payload.phone?.trim(), companyName: payload.companyName.trim(), industry: payload.industry || 'Food & Beverage Processing', serviceId: payload.serviceId, serviceTitle: payload.serviceTitle || 'General Compliance Advisory', auditStandard: payload.auditStandard || 'FSSC 22000 / BRCGS', preferredContactMethod: payload.preferredContactMethod || 'EMAIL', message: payload.message.trim(), status: 'NEW', assignedTo: undefined, sourcePage: payload.sourcePage || '/contact', privacyAcknowledged: true, notes: [], statusHistory: [{ id: `hist-${randomUUID()}`, enquiryId: id, previousStatus: 'NEW', newStatus: 'NEW', changedByName: 'Public intake', changedByEmail: 'api@essorcompliance.com', reason: 'Inbound submission received', createdAt: now }], createdAt: now, updatedAt: now };
    await enquiries.save(enquiry); return { enquiry, referenceNumber };
  }
  static async updateStatus(id: string, status: EnquiryStatus, reason: string | undefined, actor: User): Promise<Enquiry> {
    if (!statuses.includes(status)) throw Object.assign(new Error('Invalid enquiry status'), { status: 400 }); const target = await enquiries.find(id); if (!target) throw Object.assign(new Error('Enquiry not found'), { status: 404 });
    const previousStatus = target.status; target.status = status; target.updatedAt = new Date().toISOString(); target.statusHistory.unshift({ id: `hist-${randomUUID()}`, enquiryId: id, previousStatus, newStatus: status, changedByName: actor.name, changedByEmail: actor.email, reason: reason?.trim(), createdAt: target.updatedAt });
    await enquiries.save(target); await AuditLogService.log(actor, 'UPDATE_STATUS', 'ENQUIRY', id, `Status changed from ${previousStatus} to ${status}`); return target;
  }
  static async addNote(id: string, note: string, actor: User): Promise<Enquiry> {
    if (!note?.trim()) throw Object.assign(new Error('A note is required'), { status: 400 }); const target = await enquiries.find(id); if (!target) throw Object.assign(new Error('Enquiry not found'), { status: 404 });
    target.notes.unshift({ id: `note-${randomUUID()}`, enquiryId: id, authorName: actor.name, authorEmail: actor.email, note: note.trim(), createdAt: new Date().toISOString() }); target.updatedAt = new Date().toISOString(); await enquiries.save(target); await AuditLogService.log(actor, 'ADD_NOTE', 'ENQUIRY', id, 'Added follow-up note'); return target;
  }
  static async assignEnquiry(id: string, assignedTo: string, actor: User): Promise<Enquiry> { const target = await enquiries.find(id); if (!target) throw Object.assign(new Error('Enquiry not found'), { status: 404 }); target.assignedTo = assignedTo?.trim() || undefined; target.updatedAt = new Date().toISOString(); await enquiries.save(target); await AuditLogService.log(actor, 'ASSIGN', 'ENQUIRY', id, `Assigned to ${target.assignedTo || 'unassigned'}`); return target; }
  static async generateCsvExport(): Promise<string> { const rows = await this.getAllEnquiries(); const quote = (value: unknown) => `"${String(value || '').replace(/"/g, '""')}"`; return [['Reference Number','Date','Company','Contact','Email','Phone','Service','Status','Assigned To'].join(','), ...rows.map(e => [e.referenceNumber, e.createdAt, e.companyName, e.name, e.email, e.phone, e.serviceTitle, e.status, e.assignedTo].map(quote).join(','))].join('\n'); }
}
