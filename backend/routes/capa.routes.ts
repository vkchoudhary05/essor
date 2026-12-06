import { Router } from 'express';
import { CapaController } from '../controllers/capa.controller';
import { requireRoles, roleGroups } from '../middlewares/authorization.middleware';

export const capaRouter = Router();

capaRouter.get('/', CapaController.getAll);
capaRouter.post('/', requireRoles(...roleGroups.OPERATIONS, 'AUDITOR_CONSULTANT', 'CLIENT_ADMIN', 'CLIENT_STAFF'), CapaController.upsert);
capaRouter.post('/:id/evidence', requireRoles(...roleGroups.OPERATIONS, 'CLIENT_ADMIN', 'CLIENT_STAFF'), CapaController.attachEvidence);
capaRouter.patch('/:id/review', requireRoles(...roleGroups.REVIEWERS), CapaController.review);
