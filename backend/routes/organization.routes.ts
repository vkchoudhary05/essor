import { Router } from 'express';
import { OrganizationController } from '../controllers/organization.controller';
import { requireRoles, roleGroups } from '../middlewares/authorization.middleware';

export const organizationRouter = Router();

organizationRouter.get('/', OrganizationController.getAll);
organizationRouter.post('/', requireRoles(...roleGroups.OPERATIONS), OrganizationController.upsert);
organizationRouter.post('/:id/sites', requireRoles(...roleGroups.OPERATIONS), OrganizationController.addSite);
