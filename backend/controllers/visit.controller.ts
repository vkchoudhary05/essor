import { Response } from 'express';
import { AuthenticatedRequest } from '../types';
import { VisitService } from '../services/visit.service';
import { getActor } from '../middlewares/auth.middleware';

export class VisitController {
  static async getAll(req: AuthenticatedRequest, res: Response): Promise<void> {
    const list = await VisitService.getAllVisits(getActor(req));
    res.json(list);
  }

  static async upsert(req: AuthenticatedRequest, res: Response): Promise<void> {
    const actor = getActor(req);
    const updated = await VisitService.upsertVisit(req.body, actor);
    res.json(updated);
  }

  static async review(req: AuthenticatedRequest, res: Response): Promise<void> {
    const actor = getActor(req);
    const { id } = req.params;
    const { decision, notes } = req.body;
    try {
      const updated = await VisitService.reviewVisit(id, decision, notes, actor);
      res.json(updated);
    } catch (err: any) {
      res.status(err.status || 404).json({ error: err.message || 'Visit not found' });
    }
  }
}
