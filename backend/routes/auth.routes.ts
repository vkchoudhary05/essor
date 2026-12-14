import { Router } from 'express';
import { AuthController } from '../controllers/auth.controller';
import { requireRoles } from '../middlewares/authorization.middleware';
import { asyncHandler } from './async-handler';

export const authRouter = Router();

authRouter.get('/setup-status', asyncHandler(AuthController.getSetupStatus));
authRouter.post('/setup-admin', asyncHandler(AuthController.setupAdmin));
authRouter.post('/login', asyncHandler(AuthController.login));
authRouter.post('/register', asyncHandler(AuthController.register));
authRouter.post('/logout', asyncHandler(AuthController.logout));
authRouter.get('/me', AuthController.getMe);
authRouter.post('/switch-role', requireRoles('SUPER_ADMIN'), asyncHandler(AuthController.switchRole));
authRouter.get('/users', requireRoles('SUPER_ADMIN', 'ADMIN', 'OPERATIONS_MANAGER'), asyncHandler(AuthController.listUsers));
authRouter.post('/users', requireRoles('SUPER_ADMIN', 'ADMIN'), asyncHandler(AuthController.createUser));
