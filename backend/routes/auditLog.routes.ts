import { Router } from 'express';
import { AuditLogController } from '../controllers/auditLog.controller';
import { requireRoles } from '../middlewares/authorization.middleware';

export const auditLogRouter = Router();

auditLogRouter.get('/', requireRoles('SUPER_ADMIN', 'ADMIN'), AuditLogController.getLogs);
