import { Response } from 'express';
import { AuthenticatedRequest } from '../types';
import { OrganizationService } from '../services/organization.service';
import { getActor } from '../middlewares/auth.middleware';

export class OrganizationController {
  static async getAll(req: AuthenticatedRequest, res: Response): Promise<void> {
    const list = await OrganizationService.getAllOrganizations(getActor(req));
    res.json(list);
  }

  static async upsert(req: AuthenticatedRequest, res: Response): Promise<void> {
    const actor = getActor(req);
    const updated = await OrganizationService.upsertOrganization(req.body, actor);
    res.json(updated);
  }

  static async addSite(req: AuthenticatedRequest, res: Response): Promise<void> {
    const actor = getActor(req);
    const { id } = req.params;
    try {
      const site = await OrganizationService.addSite(id, req.body, actor);
      res.json(site);
    } catch (err: any) {
      res.status(err.status || 404).json({ error: err.message || 'Organization not found' });
    }
  }
}
