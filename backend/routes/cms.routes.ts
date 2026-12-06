import { Router } from 'express';
import { CmsController } from '../controllers/cms.controller';
import { requireRoles } from '../middlewares/authorization.middleware';
import { asyncHandler } from './async-handler';

export const cmsRouter = Router();

cmsRouter.get('/', asyncHandler(CmsController.getCMS));
cmsRouter.put('/', requireRoles('SUPER_ADMIN', 'ADMIN', 'CONTENT_MANAGER'), asyncHandler(CmsController.updateCMS));
