import { Router } from 'express';
import { VisitController } from '../controllers/visit.controller';
import { requireRoles, roleGroups } from '../middlewares/authorization.middleware';
import { asyncHandler } from './async-handler';

export const visitRouter = Router();

visitRouter.get('/', asyncHandler(VisitController.getAll));
visitRouter.post('/', requireRoles(...roleGroups.OPERATIONS, 'AUDITOR_CONSULTANT'), asyncHandler(VisitController.upsert));
visitRouter.patch('/:id/review', requireRoles(...roleGroups.REVIEWERS), asyncHandler(VisitController.review));

