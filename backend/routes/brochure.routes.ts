import { Router, Request, Response } from 'express';
import { BrochureService, BROCHURE_DOWNLOAD_NAME, brochureFile, brochureTokenReference, recordBrochureOpened } from '../services/brochure.service';
import { publicFormLimit } from '../middlewares/rateLimit.middleware';
import { asyncHandler } from './async-handler';

export const brochureRouter = Router();

/** Public: name + email in, a signed download link out (also emailed). */
brochureRouter.post(
  '/request',
  publicFormLimit,
  asyncHandler(async (req: Request, res: Response) => {
    const proto = req.header('x-forwarded-proto')?.split(',')[0]?.trim() || req.protocol || 'http';
    const host = req.get('host')?.replace(/[\r\n\s]/g, '');
    try {
      const result = await BrochureService.request(req.body || {}, host ? `${proto}://${host}` : undefined);
      res.status(201).json(result);
    } catch (err: any) {
      if (!err?.status) console.error('[Brochure] Request failed:', err);
      res.status(err?.status || 500).json({ error: err?.status ? err.message : 'Could not prepare the brochure. Please try again.' });
    }
  })
);

/** Public: streams the PDF for a valid link. */
brochureRouter.get('/download', (req: Request, res: Response) => {
  const token = typeof req.query.token === 'string' ? req.query.token : '';
  const reference = brochureTokenReference(token);
  if (!reference) {
    res.status(410).type('html').send(
      '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Link expired</title>' +
        '<body style="font-family:Segoe UI,Arial,sans-serif;max-width:520px;margin:60px auto;padding:0 20px;color:#0f172a">' +
        '<h1 style="color:#012B53">This brochure link has expired</h1><p>Please request a fresh copy on our website.</p>' +
        '<p><a href="https://www.essorcompliance.com/" style="color:#0C5A91;font-weight:700">Go to essorcompliance.com</a></p></body>'
    );
    return;
  }
  const file = brochureFile();
  if (!file) {
    res.status(503).json({ error: 'The brochure is not available right now.' });
    return;
  }
  // Shown on the lead in the admin panel. Never blocks or breaks the download.
  recordBrochureOpened(reference).catch((err) => console.error('[Brochure] Could not record the download:', err?.message || err));
  res.setHeader('Cache-Control', 'private, max-age=3600');
  res.setHeader('X-Robots-Tag', 'noindex');
  // Shared CORP is "same-site"; the website (www) and API (api.) are the same site.
  res.download(file.path, BROCHURE_DOWNLOAD_NAME, (err) => {
    if (err && !res.headersSent) res.status(500).end();
  });
});
