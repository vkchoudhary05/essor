import { Router } from 'express';
import { StatsController } from '../controllers/stats.controller';
import { asyncHandler } from './async-handler';

export const statsRouter = Router();

statsRouter.get('/', asyncHandler(StatsController.getStats));

