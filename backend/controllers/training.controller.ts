import { Response } from 'express';
import { AuthenticatedRequest } from '../types';
import { TrainingService } from '../services/training.service';
import { getActor } from '../middlewares/auth.middleware';

/**
 * Where the learner's browser goes after PayU. PayU returns to the API (api.essorcompliance.com),
 * which has no pages, so a bare "/training" would show "Cannot GET /training". Send them to the
 * website: PUBLIC_SITE_URL, else the www twin of an api. host, else this same host (local runs).
 */
function siteUrlFor(req: AuthenticatedRequest, path: string): string {
  const configured = process.env.PUBLIC_SITE_URL?.trim().replace(/\/$/, '');
  if (configured && /^https?:\/\//.test(configured)) return `${configured}${path}`;
  const host = (req.get('host') || '').toLowerCase().replace(/[^a-z0-9.:-]/g, '');
  if (host.startsWith('api.')) return `https://www.${host.slice(4)}${path}`;
  return path;
}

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
      const proto = req.header('x-forwarded-proto')?.split(',')[0]?.trim() || req.protocol || 'http';
      const host = req.get('host')?.replace(/[\r\n\s]/g, '');
      const origin = host ? `${proto}://${host}` : undefined;
      const order = await TrainingService.createStudentRegistrationOrder(req.body, origin);
      res.status(201).json(order);
    } catch (err: any) {
      res.status(err.status || 500).json({ error: err.message || 'Unable to create training payment order' });
    }
  }

  static async handlePayuCallback(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const payload = { ...(req.query as Record<string, string>), ...(req.body as Record<string, string>) };
      const { redirectPath } = await TrainingService.handlePayuCallback(payload);
      res.redirect(303, siteUrlFor(req, redirectPath));
    } catch (err: any) {
      // Internal errors are logged, not shown: the learner gets a safe message and their reference.
      console.error('[PayU] Callback handling failed:', err);
      const txnid = typeof req.body?.txnid === 'string' ? req.body.txnid : typeof req.query?.txnid === 'string' ? req.query.txnid : '';
      const params = new URLSearchParams({
        payment: 'pending',
        reason: 'We could not confirm your payment just now. This page will keep checking; no need to pay again.'
      });
      if (/^[A-Za-z0-9_-]{6,64}$/.test(txnid)) params.set('txnid', txnid);
      res.redirect(303, siteUrlFor(req, `/training?${params.toString()}`));
    }
  }

  /** Public: current state of one PayU payment (re-checked with PayU). */
  static async getPayuPaymentStatus(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      res.set('Cache-Control', 'no-store');
      res.json(await TrainingService.getPayuPaymentStatus(String(req.params.txnid || '')));
    } catch (err: any) {
      res.status(err.status || 500).json({ error: err.status ? err.message : 'Could not check the payment right now.' });
    }
  }

  static async getMyBookings(req: AuthenticatedRequest, res: Response): Promise<void> {
    const actor = getActor(req);
    const bookings = await TrainingService.getStudentBookings(actor);
    res.json(bookings);
  }

  // ---- Online training desk (admin) ----
  static async listAdminBookings(_req: AuthenticatedRequest, res: Response): Promise<void> {
    const [bookings, liveClasses] = await Promise.all([TrainingService.listBookingsForAdmin(), TrainingService.listLiveClasses()]);
    res.json({ bookings, liveClasses });
  }

  static async saveLiveClass(req: AuthenticatedRequest, res: Response): Promise<void> {
    const { notify, ...liveClass } = req.body || {};
    const result = await TrainingService.saveLiveClass(req.params.courseId, liveClass, notify === true, getActor(req));
    res.json(result);
  }

  static async markBookingPaid(req: AuthenticatedRequest, res: Response): Promise<void> {
    res.json(await TrainingService.markBookingPaid(req.params.reference, getActor(req)));
  }

  static async issueBookingCertificate(req: AuthenticatedRequest, res: Response): Promise<void> {
    const base = process.env.PUBLIC_SITE_URL?.trim() || process.env.APP_URL?.trim() || 'https://www.essorcompliance.com';
    res.json(await TrainingService.issueCertificateForBooking(req.params.reference, getActor(req), base));
  }

  /** Instant certificate: name + course in, certificate out (no booking or batch needed). */
  static async issueInstantCertificate(req: AuthenticatedRequest, res: Response): Promise<void> {
    const base = process.env.PUBLIC_SITE_URL?.trim() || process.env.APP_URL?.trim() || 'https://www.essorcompliance.com';
    const result = await TrainingService.issueInstantCertificate(req.body || {}, getActor(req), base);
    res.status(result.alreadyIssued ? 200 : 201).json(result);
  }
}
