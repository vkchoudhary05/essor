import { Response } from 'express';
import { AuthenticatedRequest } from '../types';
import { TrainingService } from '../services/training.service';
import { getActor } from '../middlewares/auth.middleware';

export class TrainingController {
  static async getAllSessions(req: AuthenticatedRequest, res: Response): Promise<void> {
    const list = await TrainingService.getAllSessions(getActor(req));
    res.json(list);
  }

  static async upsertSession(req: AuthenticatedRequest, res: Response): Promise<void> {
    const actor = getActor(req);
    const updated = await TrainingService.upsertSession(req.body, actor);
    res.json(updated);
  }

  static async enrollParticipant(req: AuthenticatedRequest, res: Response): Promise<void> {
    const actor = getActor(req);
    const { id } = req.params;
    const { participantName, participantEmail } = req.body;
    try {
      const updated = await TrainingService.enrollParticipant(id, participantName, participantEmail, actor);
      res.json(updated);
    } catch (err: any) {
      res.status(err.status || 404).json({ error: err.message || 'Session not found' });
    }
  }

  static async recordAttendance(req: AuthenticatedRequest, res: Response): Promise<void> {
    const actor = getActor(req);
    const { sessionId, enrollmentId } = req.params;
    const { status } = req.body;
    try {
      const updated = await TrainingService.recordAttendance(sessionId, enrollmentId, status, actor);
      res.json(updated);
    } catch (err: any) {
      res.status(err.status || 404).json({ error: err.message || 'Enrollment not found' });
    }
  }

  static async recordAssessment(req: AuthenticatedRequest, res: Response): Promise<void> {
    const actor = getActor(req);
    const { sessionId, enrollmentId } = req.params;
    const { score, remarks } = req.body;
    try {
      const updated = await TrainingService.recordAssessment(sessionId, enrollmentId, Number(score), remarks, actor);
      res.json(updated);
    } catch (err: any) {
      res.status(err.status || 404).json({ error: err.message || 'Enrollment not found' });
    }
  }

  static async approveAndIssue(req: AuthenticatedRequest, res: Response): Promise<void> {
    const actor = getActor(req);
    const { sessionId, enrollmentId } = req.params;
    try {
      const result = await TrainingService.approveAndIssue(sessionId, enrollmentId, actor);
      res.json(result);
    } catch (err: any) {
      res.status(err.status || 404).json({ error: err.message || 'Enrollment not found' });
    }
  }

  static async createStudentRegistrationOrder(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const order = await TrainingService.createStudentRegistrationOrder(req.body);
      res.status(201).json(order);
    } catch (err: any) {
      res.status(err.status || 500).json({ error: err.message || 'Unable to create training payment order' });
    }
  }

  static async verifyStudentRegistrationPayment(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const result = await TrainingService.verifyStudentRegistrationPayment(req.body);
      res.json(result);
    } catch (err: any) {
      res.status(err.status || 500).json({ error: err.message || 'Unable to verify training payment' });
    }
  }
}
