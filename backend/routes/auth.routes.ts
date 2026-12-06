import { Router } from 'express';
import { AuthController } from '../controllers/auth.controller';
import { requireRoles, roleGroups } from '../middlewares/authorization.middleware';

export const authRouter = Router();

authRouter.get('/me', AuthController.getMe);
authRouter.post('/login', AuthController.login);
authRouter.post('/logout', AuthController.logout);
