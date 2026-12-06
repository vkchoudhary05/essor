import { Router } from 'express';
import { TrainingController } from '../controllers/training.controller';
import { requireRoles, roleGroups } from '../middlewares/authorization.middleware';

export const trainingRouter = Router();

trainingRouter.post('/registrations/order', TrainingController.createStudentRegistrationOrder);
trainingRouter.post('/registrations/verify-payment', TrainingController.verifyStudentRegistrationPayment);
trainingRouter.get('/sessions', TrainingController.getAllSessions);
trainingRouter.post('/sessions', requireRoles(...roleGroups.OPERATIONS, 'TRAINER'), TrainingController.upsertSession);
trainingRouter.post('/sessions/:id/enroll', requireRoles(...roleGroups.OPERATIONS, 'TRAINER'), TrainingController.enrollParticipant);
trainingRouter.patch('/sessions/:sessionId/enrollments/:enrollmentId/attendance', requireRoles(...roleGroups.OPERATIONS, 'TRAINER'), TrainingController.recordAttendance);
trainingRouter.patch('/sessions/:sessionId/enrollments/:enrollmentId/assessment', requireRoles(...roleGroups.OPERATIONS, 'TRAINER'), TrainingController.recordAssessment);
trainingRouter.post('/sessions/:sessionId/enrollments/:enrollmentId/approve-issue', requireRoles(...roleGroups.OPERATIONS), TrainingController.approveAndIssue);
