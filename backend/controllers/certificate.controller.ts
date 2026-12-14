import { Response } from 'express';
import { AuthenticatedRequest } from '../types';
import { CertificateService } from '../services/certificate.service';
import { getActor } from '../middlewares/auth.middleware';

export class CertificateController {
  static async getAll(req: AuthenticatedRequest, res: Response): Promise<void> {
    const list = await CertificateService.getAllCertificates(getActor(req));
    res.json(list);
  }

  static async search(req: AuthenticatedRequest, res: Response): Promise<void> {
    const q = typeof req.query.q === 'string' ? req.query.q : '';
    const results = await CertificateService.searchPublicCertificates(q);
    res.json({ query: q, results });
  }

  static async verify(req: AuthenticatedRequest, res: Response): Promise<void> {
    const certNumber =
      req.params.certNumber ||
      (typeof req.query.cert === 'string' ? req.query.cert : '');
    const result = await CertificateService.verifyCertificate(certNumber);
    if (!result.certificate) {
      res.status(404).json({ error: 'Certificate not found', valid: false });
      return;
    }
    res.json(result);
  }

  static async revoke(req: AuthenticatedRequest, res: Response): Promise<void> {
    const actor = getActor(req);
    const { id } = req.params;
    const { reason } = req.body;
    try {
      const updated = await CertificateService.revokeCertificate(id, reason, actor);
      res.json(updated);
    } catch (err: any) {
      res.status(err.status || 404).json({ error: err.message || 'Certificate not found' });
    }
  }
}
