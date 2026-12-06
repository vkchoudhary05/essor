import { Router } from 'express';
import { CertificateController } from '../controllers/certificate.controller';
import { requireRoles, roleGroups } from '../middlewares/authorization.middleware';

export const certificateRouter = Router();

certificateRouter.get('/', CertificateController.getAll);
certificateRouter.get('/verify/:certNumber', CertificateController.verify);
certificateRouter.patch('/:id/revoke', requireRoles(...roleGroups.OPERATIONS), CertificateController.revoke);
