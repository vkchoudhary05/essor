import { Router } from 'express';
import { CatalogController } from '../controllers/catalog.controller';
import { requireRoles } from '../middlewares/authorization.middleware';
import { asyncHandler } from './async-handler';

export const serviceRouter = Router();
serviceRouter.get('/', asyncHandler(CatalogController.getServices));
serviceRouter.post('/', requireRoles('SUPER_ADMIN', 'ADMIN', 'CONTENT_MANAGER'), asyncHandler(CatalogController.upsertService));

export const courseRouter = Router();
courseRouter.get('/', asyncHandler(CatalogController.getCourses));
courseRouter.post('/', requireRoles('SUPER_ADMIN', 'ADMIN', 'CONTENT_MANAGER', 'TRAINER'), asyncHandler(CatalogController.upsertCourse));
