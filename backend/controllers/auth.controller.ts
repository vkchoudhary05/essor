import { Response } from 'express';
import { AuthenticatedRequest } from '../types';
import { AuthService } from '../services/auth.service';
import { getActor } from '../middlewares/auth.middleware';

export class AuthController {
  static getMe(req: AuthenticatedRequest, res: Response): void {
    const actor = getActor(req);
    res.json(actor);
  }

  static async login(req: AuthenticatedRequest, res: Response): Promise<void> {
    const { email, password } = req.body;
    if (typeof email !== 'string' || !/^\S+@\S+\.\S+$/.test(email) || typeof password !== 'string') { res.status(400).json({ error: 'A valid email and password are required' }); return; }
    try { res.json(await AuthService.login(email, password)); } catch (error: any) { res.status(error.status || 500).json({ error: error.message || 'Login failed' }); }
  }

  static async logout(req: AuthenticatedRequest, res: Response): Promise<void> {
    const token = req.header('Authorization')?.replace(/^Bearer\s+/i, '');
    if (!token) { res.status(400).json({ error: 'Authorization token is required' }); return; }
    await AuthService.logout(token);
    res.status(204).end();
  }
}
