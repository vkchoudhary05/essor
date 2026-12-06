import { Response } from 'express';
import { AuthenticatedRequest } from '../types';
import { CmsService } from '../services/cms.service';
import { getActor } from '../middlewares/auth.middleware';

export class CmsController {
  static async getCMS(_req: AuthenticatedRequest, res: Response): Promise<void> {
    const cms = await CmsService.getCMS();
    res.json(cms);
  }

  static async updateCMS(req: AuthenticatedRequest, res: Response): Promise<void> {
    const actor = getActor(req);
    const updated = await CmsService.updateCMS(req.body, actor);
    res.json(updated);
  }
}
