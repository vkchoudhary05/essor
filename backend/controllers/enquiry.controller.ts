import { Response } from 'express';
import { AuthenticatedRequest } from '../types';
import { EnquiryService } from '../services/enquiry.service';
import { getActor } from '../middlewares/auth.middleware';

export class EnquiryController {
  static async getAll(_req: AuthenticatedRequest, res: Response): Promise<void> {
    const list = await EnquiryService.getAllEnquiries();
    res.json(list);
  }

  static async create(req: AuthenticatedRequest, res: Response): Promise<void> {
    const result = await EnquiryService.createEnquiry(req.body);
    res.status(201).json(result);
  }

  static async updateStatus(req: AuthenticatedRequest, res: Response): Promise<void> {
    const actor = getActor(req);
    const { id } = req.params;
    const { status, reason } = req.body;
    try {
      const updated = await EnquiryService.updateStatus(id, status, reason, actor);
      res.json(updated);
    } catch (err: any) {
      res.status(err.status || 404).json({ error: err.message || 'Enquiry not found' });
    }
  }

  static async addNote(req: AuthenticatedRequest, res: Response): Promise<void> {
    const actor = getActor(req);
    const { id } = req.params;
    const { note } = req.body;
    try {
      const updated = await EnquiryService.addNote(id, note, actor);
      res.json(updated);
    } catch (err: any) {
      res.status(err.status || 404).json({ error: err.message || 'Enquiry not found' });
    }
  }

  static async assign(req: AuthenticatedRequest, res: Response): Promise<void> {
    const actor = getActor(req);
    const { id } = req.params;
    const { assignedTo } = req.body;
    try {
      const updated = await EnquiryService.assignEnquiry(id, assignedTo, actor);
      res.json(updated);
    } catch (err: any) {
      res.status(err.status || 404).json({ error: err.message || 'Enquiry not found' });
    }
  }

  static async exportCsv(_req: AuthenticatedRequest, res: Response): Promise<void> {
    const csv = await EnquiryService.generateCsvExport();
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="essor_enquiries_export.csv"');
    res.send(csv);
  }
}
