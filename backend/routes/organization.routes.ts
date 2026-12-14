import { Router } from 'express';
import { OrganizationController } from '../controllers/organization.controller';
import { requireRoles, roleGroups } from '../middlewares/authorization.middleware';
import { asyncHandler } from './async-handler';

export const organizationRouter = Router();

organizationRouter.get('/', asyncHandler(OrganizationController.getAll));
organizationRouter.post('/', requireRoles(...roleGroups.OPERATIONS), asyncHandler(OrganizationController.upsert));
organizationRouter.post('/:id/sites', requireRoles(...roleGroups.OPERATIONS), asyncHandler(OrganizationController.addSite));

