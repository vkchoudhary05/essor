import { Router } from 'express';
import { paymentStatusLimit, publicFormLimit } from '../middlewares/rateLimit.middleware';
import { TrainingController } from '../controllers/training.controller';
import { requireRoles, roleGroups } from '../middlewares/authorization.middleware';
import { asyncHandler } from './async-handler';

export const trainingRouter = Router();

trainingRouter.post('/registrations/order', publicFormLimit, asyncHandler(TrainingController.createStudentRegistrationOrder));
trainingRouter.post('/payu/callback', asyncHandler(TrainingController.handlePayuCallback));
trainingRouter.post('/payu/success', asyncHandler(TrainingController.handlePayuCallback));
trainingRouter.post('/payu/failure', asyncHandler(TrainingController.handlePayuCallback));
trainingRouter.get('/payu/success', asyncHandler(TrainingController.handlePayuCallback));
trainingRouter.get('/payu/failure', asyncHandler(TrainingController.handlePayuCallback));
trainingRouter.get('/payu/status/:txnid', paymentStatusLimit, asyncHandler(TrainingController.getPayuPaymentStatus));
trainingRouter.get('/my-bookings', asyncHandler(TrainingController.getMyBookings));
trainingRouter.get('/admin/bookings', requireRoles(...roleGroups.OPERATIONS), asyncHandler(TrainingController.listAdminBookings));
trainingRouter.put('/admin/courses/:courseId/live-class', requireRoles(...roleGroups.OPERATIONS), asyncHandler(TrainingController.saveLiveClass));
trainingRouter.post('/admin/bookings/:reference/mark-paid', requireRoles(...roleGroups.OPERATIONS), asyncHandler(TrainingController.markBookingPaid));
trainingRouter.post('/admin/bookings/:reference/certificate', requireRoles(...roleGroups.OPERATIONS), asyncHandler(TrainingController.issueBookingCertificate));
trainingRouter.post('/admin/certificates/instant', requireRoles(...roleGroups.OPERATIONS), asyncHandler(TrainingController.issueInstantCertificate));
trainingRouter.get('/sessions', asyncHandler(TrainingController.getAllSessions));
trainingRouter.post('/sessions', requireRoles(...roleGroups.OPERATIONS, 'TRAINER'), asyncHandler(TrainingController.upsertSession));
trainingRouter.post('/sessions/:id/enroll', requireRoles(...roleGroups.OPERATIONS, 'TRAINER'), asyncHandler(TrainingController.enrollParticipant));
trainingRouter.patch('/sessions/:sessionId/enrollments/:enrollmentId/attendance', requireRoles(...roleGroups.OPERATIONS, 'TRAINER'), asyncHandler(TrainingController.recordAttendance));
trainingRouter.patch('/sessions/:sessionId/enrollments/:enrollmentId/assessment', requireRoles(...roleGroups.OPERATIONS, 'TRAINER'), asyncHandler(TrainingController.recordAssessment));
trainingRouter.post('/sessions/:sessionId/enrollments/:enrollmentId/approve-issue', requireRoles(...roleGroups.OPERATIONS), asyncHandler(TrainingController.approveAndIssue));

