import { Router } from 'express';
import { publicFormLimit } from '../middlewares/rateLimit.middleware';
import { EnquiryController } from '../controllers/enquiry.controller';
import { requireRoles, roleGroups } from '../middlewares/authorization.middleware';
import { asyncHandler } from './async-handler';

export const enquiryRouter = Router();

enquiryRouter.get('/', requireRoles(...roleGroups.STAFF), asyncHandler(EnquiryController.getAll));
enquiryRouter.get('/smtp-status', requireRoles(...roleGroups.STAFF), asyncHandler(EnquiryController.getSmtpStatus));
enquiryRouter.get('/email-logs', requireRoles(...roleGroups.STAFF), asyncHandler(EnquiryController.getEmailLogs));
enquiryRouter.post('/email-logs/retry-queued', requireRoles(...roleGroups.STAFF), asyncHandler(EnquiryController.retryQueuedEmails));
enquiryRouter.post('/email-logs/:id/retry', requireRoles(...roleGroups.STAFF), asyncHandler(EnquiryController.retryEmailLog));
enquiryRouter.get('/export/csv', requireRoles(...roleGroups.STAFF), asyncHandler(EnquiryController.exportCsv));
enquiryRouter.post('/', publicFormLimit, asyncHandler(EnquiryController.create));
enquiryRouter.patch('/:id/status', requireRoles(...roleGroups.STAFF), asyncHandler(EnquiryController.updateStatus));
enquiryRouter.post('/:id/notes', requireRoles(...roleGroups.STAFF), asyncHandler(EnquiryController.addNote));
enquiryRouter.patch('/:id/assign', requireRoles('SUPER_ADMIN', 'ADMIN', 'OPERATIONS_MANAGER', 'SALES'), asyncHandler(EnquiryController.assign));
