import { Response } from 'express';
import { AuthenticatedRequest } from '../types';
import { AuditLogService } from '../services/auditLog.service';

export class AuditLogController {
  static async getLogs(_req: AuthenticatedRequest, res: Response): Promise<void> {
    const logs = await AuditLogService.getLogs();
    res.json(logs);
  }
}
