import { Router } from 'express';
import { AuditLogController } from '../controllers/auditLog.controller';
import { requireRoles } from '../middlewares/authorization.middleware';
import { asyncHandler } from './async-handler';

export const auditLogRouter = Router();

auditLogRouter.get('/', requireRoles('SUPER_ADMIN', 'ADMIN'), asyncHandler(AuditLogController.getLogs));

