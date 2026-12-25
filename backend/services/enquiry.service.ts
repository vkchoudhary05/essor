import { randomUUID } from 'crypto';
import { enquiries } from '../repositories/enquiry.repository';
import { AuditLogService } from './auditLog.service';
import { EmailService, classifyEnquiryCategory } from './email.service';
import { Enquiry, EnquiryCategory, EnquiryStatus, User } from '../types';

const statuses: EnquiryStatus[] = ['NEW', 'CONTACTED', 'QUALIFIED', 'PROPOSAL_SENT', 'CONVERTED', 'CLOSED', 'SPAM'];

export interface CreateEnquiryPayload extends Partial<Enquiry> {
  enquiryType?: string;
  skipAutoEmail?: boolean;
}

export class EnquiryService {
  static getAllEnquiries(): Promise<Enquiry[]> {
    return enquiries.list();
  }

  static async createEnquiry(
    payload: CreateEnquiryPayload
  ): Promise<{
    enquiry: Enquiry;
    referenceNumber: string;
    emailStatus: 'SENT' | 'QUEUED_NO_SMTP' | 'FAILED';
    emailFrom: string;
  }> {
    if (
      !payload.name?.trim() ||
      !payload.companyName?.trim() ||
      !payload.privacyAcknowledged ||
      !payload.email ||
      !/^\S+@\S+\.\S+$/.test(payload.email.trim())
    ) {
      throw Object.assign(
        new Error('Name, company/college, valid email, and privacy acknowledgement are required'),
        { status: 400 }
      );
    }

    const id = `enq-${randomUUID()}`;
    const now = new Date().toISOString();
    let referenceNumber = payload.referenceNumber?.trim();
    if (!referenceNumber) {
      const count = (await enquiries.count()) + 1;
      referenceNumber = `ECS-${new Date().getFullYear()}-${String(count).padStart(4, '0')}`;
      // Counts are not unique under concurrent submissions or after deletions.
      if (await enquiries.findByReference(referenceNumber)) {
        referenceNumber = `${referenceNumber}-${randomUUID().slice(0, 4).toUpperCase()}`;
      }
    }
    const messageText = payload.message?.trim() || `${payload.serviceTitle || 'Compliance Advisory'} enquiry submitted via ${payload.sourcePage || '/contact'}`;

    const category: EnquiryCategory = classifyEnquiryCategory({
      category: payload.category,
      enquiryType: payload.enquiryType,
      sourcePage: payload.sourcePage,
      serviceTitle: payload.serviceTitle,
      auditStandard: payload.auditStandard,
      message: messageText
    });

    const emailResult = payload.skipAutoEmail
      ? {
          status: 'QUEUED_NO_SMTP' as const,
          fromAddress: 'ESSOR Compliance Academy <training@essorcompliance.com>',
          notifyAddress: 'training@essorcompliance.com'
        }
      : await EmailService.sendEnquiryEmails({
          enquiryId: id,
          referenceNumber,
          category,
          recipientName: payload.name.trim(),
          recipientEmail: payload.email.trim().toLowerCase(),
          phone: payload.phone?.trim(),
          organizationOrCollege: payload.companyName.trim(),
          subjectTopic: payload.serviceTitle || (category === 'STUDENT_TRAINING' ? 'Student & Training Program' : 'General Compliance Advisory'),
          standardOrCourse: payload.auditStandard || (category === 'STUDENT_TRAINING' ? 'Food Safety Training' : 'FSSC 22000 / BRCGS'),
          message: messageText,
          sourcePage: payload.sourcePage || '/contact'
        });

    const enquiry: Enquiry = {
      id,
      referenceNumber,
      name: payload.name.trim(),
      email: payload.email.trim().toLowerCase(),
      phone: payload.phone?.trim(),
      companyName: payload.companyName.trim(),
      industry: payload.industry || (category === 'STUDENT_TRAINING' ? 'Education / Training' : 'Food & Beverage Processing'),
      serviceId: payload.serviceId,
      serviceTitle: payload.serviceTitle || (category === 'STUDENT_TRAINING' ? 'Training & Capability' : 'General Compliance Advisory'),
      auditStandard: payload.auditStandard || (category === 'STUDENT_TRAINING' ? 'Food Safety Training' : 'FSSC 22000 / BRCGS'),
      category,
      emailStatus: emailResult.status,
      emailFrom: emailResult.fromAddress,
      preferredContactMethod: payload.preferredContactMethod || 'EMAIL',
      message: messageText,
      status: 'NEW',
      assignedTo: undefined,
      sourcePage: payload.sourcePage || '/contact',
      privacyAcknowledged: true,
      notes: [],
      statusHistory: [
        {
          id: `hist-${randomUUID()}`,
          enquiryId: id,
          previousStatus: 'NEW',
          newStatus: 'NEW',
          changedByName: 'Public intake',
          changedByEmail: emailResult.notifyAddress,
          reason: `Inbound submission received (${category}) · Email ${emailResult.status}`,
          createdAt: now
        }
      ],
      createdAt: now,
      updatedAt: now
    };

    await enquiries.save(enquiry);
    return {
      enquiry,
      referenceNumber,
      emailStatus: emailResult.status,
      emailFrom: emailResult.fromAddress
    };
  }

  static async updateStatus(id: string, status: EnquiryStatus, reason: string | undefined, actor: User): Promise<Enquiry> {
    if (!statuses.includes(status)) throw Object.assign(new Error('Invalid enquiry status'), { status: 400 });
    const target = await enquiries.find(id);
    if (!target) throw Object.assign(new Error('Enquiry not found'), { status: 404 });
    const previousStatus = target.status;
    target.status = status;
    target.updatedAt = new Date().toISOString();
    target.statusHistory.unshift({
      id: `hist-${randomUUID()}`,
      enquiryId: id,
      previousStatus,
      newStatus: status,
      changedByName: actor.name,
      changedByEmail: actor.email,
      reason: reason?.trim(),
      createdAt: target.updatedAt
    });
    await enquiries.save(target);
    await AuditLogService.log(actor, 'UPDATE_STATUS', 'ENQUIRY', id, `Status changed from ${previousStatus} to ${status}`);
    return target;
  }

  static async addNote(id: string, note: string, actor: User): Promise<Enquiry> {
    if (!note?.trim()) throw Object.assign(new Error('A note is required'), { status: 400 });
    const target = await enquiries.find(id);
    if (!target) throw Object.assign(new Error('Enquiry not found'), { status: 404 });
    target.notes.unshift({
      id: `note-${randomUUID()}`,
      enquiryId: id,
      authorName: actor.name,
      authorEmail: actor.email,
      note: note.trim(),
      createdAt: new Date().toISOString()
    });
    target.updatedAt = new Date().toISOString();
    await enquiries.save(target);
    await AuditLogService.log(actor, 'ADD_NOTE', 'ENQUIRY', id, 'Added follow-up note');
    return target;
  }

  static async assignEnquiry(id: string, assignedTo: string, actor: User): Promise<Enquiry> {
    const target = await enquiries.find(id);
    if (!target) throw Object.assign(new Error('Enquiry not found'), { status: 404 });
    target.assignedTo = assignedTo?.trim() || undefined;
    target.updatedAt = new Date().toISOString();
    await enquiries.save(target);
    await AuditLogService.log(actor, 'ASSIGN', 'ENQUIRY', id, `Assigned to ${target.assignedTo || 'unassigned'}`);
    return target;
  }

  static async updateBookingMailStatus(
    referenceNumber: string,
    emailStatus: 'SENT' | 'QUEUED_NO_SMTP' | 'FAILED',
    emailFrom: string,
    noteText?: string,
    nextStatus?: EnquiryStatus
  ): Promise<Enquiry | undefined> {
    const target = await enquiries.findByReference(referenceNumber);
    if (!target) return undefined;
    const now = new Date().toISOString();
    target.emailStatus = emailStatus;
    target.emailFrom = emailFrom;
    if (nextStatus && target.status !== nextStatus) {
      target.statusHistory.unshift({
        id: `hist-${randomUUID()}`,
        enquiryId: target.id,
        previousStatus: target.status,
        newStatus: nextStatus,
        changedByName: 'PayU Payment Gateway',
        changedByEmail: emailFrom,
        reason: noteText || `Status updated to ${nextStatus}`,
        createdAt: now
      });
      target.status = nextStatus;
    }
    if (noteText) {
      target.notes.unshift({
        id: `note-${randomUUID()}`,
        enquiryId: target.id,
        authorName: 'ESSOR Booking System',
        authorEmail: emailFrom,
        note: noteText,
        createdAt: now
      });
    }
    target.updatedAt = now;
    await enquiries.save(target);
    return target;
  }

  /** Records a verified PayU failure/cancellation on the booking so the student and admins see it. */
  /** Adds a staff-visible note to a booking without changing its status. */
  static async addBookingNote(
    referenceNumber: string,
    noteText: string,
    author: { name: string; email: string } = { name: 'ESSOR Booking System', email: 'training@essorcompliance.com' }
  ): Promise<void> {
    const target = await enquiries.findByReference(referenceNumber);
    if (!target) return;
    const now = new Date().toISOString();
    target.notes.unshift({
      id: `note-${randomUUID()}`,
      enquiryId: target.id,
      authorName: author.name,
      authorEmail: author.email,
      note: noteText.slice(0, 500),
      createdAt: now
    });
    target.updatedAt = now;
    await enquiries.save(target);
  }

  static async markBookingPaymentFailed(referenceNumber: string, reason: string): Promise<void> {
    const target = await enquiries.findByReference(referenceNumber);
    if (!target || target.status === 'CONVERTED' || target.status === 'CLOSED') return;
    const now = new Date().toISOString();
    const note = `PayU payment not completed: ${reason}`.slice(0, 500);
    target.statusHistory.unshift({
      id: `hist-${randomUUID()}`,
      enquiryId: target.id,
      previousStatus: target.status,
      newStatus: 'CLOSED',
      changedByName: 'PayU Payment Gateway',
      changedByEmail: 'training@essorcompliance.com',
      reason: note,
      createdAt: now
    });
    target.status = 'CLOSED';
    target.notes.unshift({
      id: `note-${randomUUID()}`,
      enquiryId: target.id,
      authorName: 'ESSOR Booking System',
      authorEmail: 'training@essorcompliance.com',
      note,
      createdAt: now
    });
    target.updatedAt = now;
    await enquiries.save(target);
  }

  static async generateCsvExport(): Promise<string> {
    const rows = await this.getAllEnquiries();
    const quote = (value: unknown) => `"${String(value || '').replace(/"/g, '""')}"`;
    return [
      ['Reference Number', 'Date', 'Category', 'Company / College', 'Contact', 'Email', 'Phone', 'Service', 'Status', 'Email Status', 'Assigned To'].join(','),
      ...rows.map((e) =>
        [
          e.referenceNumber,
          e.createdAt,
          e.category || 'BUSINESS',
          e.companyName,
          e.name,
          e.email,
          e.phone,
          e.serviceTitle,
          e.status,
          e.emailStatus || '',
          e.assignedTo
        ]
          .map(quote)
          .join(',')
      )
    ].join('\n');
  }
}
