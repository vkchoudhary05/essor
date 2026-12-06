import { Response } from 'express';
import { AuthenticatedRequest } from '../types';
import { CatalogService } from '../services/catalog.service';
import { getActor } from '../middlewares/auth.middleware';

export class CatalogController {
  static async getServices(_req: AuthenticatedRequest, res: Response): Promise<void> {
    const list = await CatalogService.getAllServices();
    res.json(list);
  }

  static async upsertService(req: AuthenticatedRequest, res: Response): Promise<void> {
    const actor = getActor(req);
    const updated = await CatalogService.upsertService(req.body, actor);
    res.json(updated);
  }

  static async getCourses(_req: AuthenticatedRequest, res: Response): Promise<void> {
    const list = await CatalogService.getAllCourses();
    res.json(list);
  }

  static async upsertCourse(req: AuthenticatedRequest, res: Response): Promise<void> {
    const actor = getActor(req);
    const updated = await CatalogService.upsertCourse(req.body, actor);
    res.json(updated);
  }
}
