import { Response } from 'express';
import { AuthenticatedRequest } from '../types';
import { EnquiryService } from '../services/enquiry.service';
import { EmailService } from '../services/email.service';
import { getActor } from '../middlewares/auth.middleware';

export class EnquiryController {
  static async getAll(_req: AuthenticatedRequest, res: Response): Promise<void> {
    const list = await EnquiryService.getAllEnquiries();
    res.json(list);
  }

  static async getEmailLogs(_req: AuthenticatedRequest, res: Response): Promise<void> {
    res.json(await EmailService.getEmailLogs());
  }

  static async getSmtpStatus(_req: AuthenticatedRequest, res: Response): Promise<void> {
    res.json(EmailService.getSmtpStatus());
  }

  static async retryEmailLog(req: AuthenticatedRequest, res: Response): Promise<void> {
    const updated = await EmailService.retryEmailLog(req.params.id);
    res.json(updated);
  }

  static async retryQueuedEmails(_req: AuthenticatedRequest, res: Response): Promise<void> {
    const summary = await EmailService.retryQueuedEmails();
    res.json(summary);
  }

  static async create(req: AuthenticatedRequest, res: Response): Promise<void> {
    // Public form: reference numbers and internal flags are always assigned by the server.
    const { referenceNumber: _ref, skipAutoEmail: _skip, ...payload } = (req.body || {}) as Record<string, unknown>;
    const result = await EnquiryService.createEnquiry(payload);
    res.status(201).json(result);
  }

  static async updateStatus(req: AuthenticatedRequest, res: Response): Promise<void> {
    const actor = getActor(req);
    const { id } = req.params;
    const { status, reason } = req.body;
    const updated = await EnquiryService.updateStatus(id, status, reason, actor);
    res.json(updated);
  }

  static async addNote(req: AuthenticatedRequest, res: Response): Promise<void> {
    const actor = getActor(req);
    const { id } = req.params;
    const { note } = req.body;
    const updated = await EnquiryService.addNote(id, note, actor);
    res.json(updated);
  }

  static async assign(req: AuthenticatedRequest, res: Response): Promise<void> {
    const actor = getActor(req);
    const { id } = req.params;
    const { assignedTo } = req.body;
    const updated = await EnquiryService.assignEnquiry(id, assignedTo, actor);
    res.json(updated);
  }

  static async exportCsv(_req: AuthenticatedRequest, res: Response): Promise<void> {
    const csv = await EnquiryService.generateCsvExport();
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="essor_enquiries_export.csv"');
    res.send(csv);
  }
}
