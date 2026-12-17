import { Response } from 'express';
import { AuthenticatedRequest } from '../types';
import { AuthService, parseLoginPortal } from '../services/auth.service';
import { getActor } from '../middlewares/auth.middleware';

export class AuthController {
  static getMe(req: AuthenticatedRequest, res: Response): void {
    const actor = getActor(req);
    res.json(actor);
  }

  static async updateMe(req: AuthenticatedRequest, res: Response): Promise<void> {
    const actor = getActor(req);
    if (!actor?.id) {
      res.status(401).json({ error: 'Please sign in to update your profile.' });
      return;
    }
    const updated = await AuthService.updateOwnProfile(actor, req.body || {});
    res.json(updated);
  }

  static async getSetupStatus(_req: AuthenticatedRequest, res: Response): Promise<void> {
    const status = await AuthService.getSetupStatus();
    res.json(status);
  }

  static async setupAdmin(req: AuthenticatedRequest, res: Response): Promise<void> {
    const { name, email, password, setupToken } = req.body || {};
    const result = await AuthService.setupAdmin({ name, email, password, setupToken });
    res.status(201).json(result);
  }

  static async login(req: AuthenticatedRequest, res: Response): Promise<void> {
    const { email, password, portal } = req.body || {};
    if (typeof email !== 'string' || !/^\S+@\S+\.\S+$/.test(email) || typeof password !== 'string') {
      res.status(400).json({ error: 'A valid email and password are required' });
      return;
    }
    const result = await AuthService.login(email, password, parseLoginPortal(portal));
    res.json(result);
  }

  static async register(req: AuthenticatedRequest, res: Response): Promise<void> {
    const result = await AuthService.registerPortalAccount(req.body || {});
    res.status(201).json(result);
  }

  static async switchRole(req: AuthenticatedRequest, res: Response): Promise<void> {
    const actor = getActor(req);
    const { role } = req.body || {};
    const result = await AuthService.switchRole(role, actor);
    res.json(result);
  }

  static async listUsers(_req: AuthenticatedRequest, res: Response): Promise<void> {
    const users = await AuthService.listUsers();
    res.json(users);
  }

  static async createUser(req: AuthenticatedRequest, res: Response): Promise<void> {
    const actor = getActor(req);
    const created = await AuthService.createUser(req.body || {}, actor);
    res.status(201).json(created);
  }

  static async logout(req: AuthenticatedRequest, res: Response): Promise<void> {
    const token = req.header('Authorization')?.replace(/^Bearer\s+/i, '');
    if (!token) {
      res.status(400).json({ error: 'Authorization token is required' });
      return;
    }
    await AuthService.logout(token);
    res.status(204).end();
  }
}
