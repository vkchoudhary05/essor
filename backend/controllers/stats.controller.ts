import { Response } from 'express';
import { AuthenticatedRequest } from '../types';
import { getActor } from '../middlewares/auth.middleware';
import { StatsService } from '../services/stats.service';

export class StatsController {
  static async getStats(req: AuthenticatedRequest, res: Response): Promise<void> {
    const stats = await StatsService.getDashboardStats(getActor(req));
    res.json(stats);
  }
}
