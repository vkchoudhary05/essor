import { Router } from 'express';
import { CertificateController } from '../controllers/certificate.controller';
import { requireRoles, roleGroups } from '../middlewares/authorization.middleware';
import { asyncHandler } from './async-handler';

export const certificateRouter = Router();

certificateRouter.get('/', asyncHandler(CertificateController.getAll));
// Staff only: the public website never lists issued certificates or the people who hold them.
// The public checks one certificate at a time by its exact number (/verify).
certificateRouter.get('/search', requireRoles(...roleGroups.OPERATIONS), asyncHandler(CertificateController.search));
certificateRouter.get('/verify', asyncHandler(CertificateController.verify));
certificateRouter.get('/verify/:certNumber', asyncHandler(CertificateController.verify));
certificateRouter.post('/download', asyncHandler(CertificateController.download));
certificateRouter.patch('/:id/revoke', requireRoles(...roleGroups.OPERATIONS), asyncHandler(CertificateController.revoke));

