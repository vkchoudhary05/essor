import { Router } from 'express';
import { EnquiryController } from '../controllers/enquiry.controller';
import { requireRoles, roleGroups } from '../middlewares/authorization.middleware';
import { asyncHandler } from './async-handler';

export const enquiryRouter = Router();

enquiryRouter.get('/', requireRoles(...roleGroups.STAFF), asyncHandler(EnquiryController.getAll));
enquiryRouter.post('/', asyncHandler(EnquiryController.create));
enquiryRouter.patch('/:id/status', requireRoles(...roleGroups.STAFF), asyncHandler(EnquiryController.updateStatus));
enquiryRouter.post('/:id/notes', requireRoles(...roleGroups.STAFF), asyncHandler(EnquiryController.addNote));
enquiryRouter.patch('/:id/assign', requireRoles('SUPER_ADMIN', 'ADMIN', 'OPERATIONS_MANAGER', 'SALES'), asyncHandler(EnquiryController.assign));
enquiryRouter.get('/export/csv', requireRoles(...roleGroups.STAFF), asyncHandler(EnquiryController.exportCsv));
