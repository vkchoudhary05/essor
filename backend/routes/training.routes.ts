import { Router } from 'express';
import { TrainingController } from '../controllers/training.controller';
import { requireRoles, roleGroups } from '../middlewares/authorization.middleware';
import { asyncHandler } from './async-handler';

export const trainingRouter = Router();

trainingRouter.post('/registrations/order', asyncHandler(TrainingController.createStudentRegistrationOrder));
trainingRouter.post('/payu/callback', asyncHandler(TrainingController.handlePayuCallback));
trainingRouter.post('/payu/success', asyncHandler(TrainingController.handlePayuCallback));
trainingRouter.post('/payu/failure', asyncHandler(TrainingController.handlePayuCallback));
trainingRouter.get('/payu/success', asyncHandler(TrainingController.handlePayuCallback));
trainingRouter.get('/payu/failure', asyncHandler(TrainingController.handlePayuCallback));
trainingRouter.get('/my-bookings', asyncHandler(TrainingController.getMyBookings));
trainingRouter.get('/sessions', asyncHandler(TrainingController.getAllSessions));
trainingRouter.post('/sessions', requireRoles(...roleGroups.OPERATIONS, 'TRAINER'), asyncHandler(TrainingController.upsertSession));
trainingRouter.post('/sessions/:id/enroll', requireRoles(...roleGroups.OPERATIONS, 'TRAINER'), asyncHandler(TrainingController.enrollParticipant));
trainingRouter.patch('/sessions/:sessionId/enrollments/:enrollmentId/attendance', requireRoles(...roleGroups.OPERATIONS, 'TRAINER'), asyncHandler(TrainingController.recordAttendance));
trainingRouter.patch('/sessions/:sessionId/enrollments/:enrollmentId/assessment', requireRoles(...roleGroups.OPERATIONS, 'TRAINER'), asyncHandler(TrainingController.recordAssessment));
trainingRouter.post('/sessions/:sessionId/enrollments/:enrollmentId/approve-issue', requireRoles(...roleGroups.OPERATIONS), asyncHandler(TrainingController.approveAndIssue));

