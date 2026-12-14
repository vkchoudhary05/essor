import { Router } from 'express';
import { CapaController } from '../controllers/capa.controller';
import { requireRoles, roleGroups } from '../middlewares/authorization.middleware';
import { asyncHandler } from './async-handler';

export const capaRouter = Router();

capaRouter.get('/', asyncHandler(CapaController.getAll));
capaRouter.post('/', requireRoles(...roleGroups.OPERATIONS, 'AUDITOR_CONSULTANT', 'CLIENT_ADMIN', 'CLIENT_STAFF'), asyncHandler(CapaController.upsert));
capaRouter.post('/:id/evidence', requireRoles(...roleGroups.OPERATIONS, 'CLIENT_ADMIN', 'CLIENT_STAFF'), asyncHandler(CapaController.attachEvidence));
capaRouter.patch('/:id/review', requireRoles(...roleGroups.REVIEWERS), asyncHandler(CapaController.review));

