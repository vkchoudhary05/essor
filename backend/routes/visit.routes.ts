import { Router } from 'express';
import { VisitController } from '../controllers/visit.controller';
import { requireRoles, roleGroups } from '../middlewares/authorization.middleware';

export const visitRouter = Router();

visitRouter.get('/', VisitController.getAll);
visitRouter.post('/', requireRoles(...roleGroups.OPERATIONS, 'AUDITOR_CONSULTANT'), VisitController.upsert);
visitRouter.patch('/:id/review', requireRoles(...roleGroups.REVIEWERS), VisitController.review);
