import { Response } from 'express';
import { AuthenticatedRequest } from '../types';
import { CapaService } from '../services/capa.service';
import { getActor } from '../middlewares/auth.middleware';

export class CapaController {
  static async getAll(req: AuthenticatedRequest, res: Response): Promise<void> {
    const list = await CapaService.getAllCapas(getActor(req));
    res.json(list);
  }

  static async upsert(req: AuthenticatedRequest, res: Response): Promise<void> {
    const actor = getActor(req);
    const updated = await CapaService.upsertCapa(req.body, actor);
    res.json(updated);
  }

  static async attachEvidence(req: AuthenticatedRequest, res: Response): Promise<void> {
    const actor = getActor(req);
    const { id } = req.params;
    try {
      const updated = await CapaService.attachEvidence(id, req.body, actor);
      res.json(updated);
    } catch (err: any) {
      res.status(err.status || 404).json({ error: err.message || 'CAPA not found' });
    }
  }

  static async review(req: AuthenticatedRequest, res: Response): Promise<void> {
    const actor = getActor(req);
    const { id } = req.params;
    const { decision, comments } = req.body;
    try {
      const updated = await CapaService.reviewCapa(id, decision, comments, actor);
      res.json(updated);
    } catch (err: any) {
      res.status(err.status || 404).json({ error: err.message || 'CAPA not found' });
    }
  }
}
