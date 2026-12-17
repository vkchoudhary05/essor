import { Router, Response } from 'express';
import { randomUUID } from 'crypto';
import { AuthenticatedRequest, ComplianceDocument } from '../types';
import { records } from '../repositories/mysql-record.repository';
import { getActor } from '../middlewares/auth.middleware';
import { assertOrganizationAccess, requireRoles, roleGroups, tenantListOptions } from '../middlewares/authorization.middleware';
import { asyncHandler } from './async-handler';

export const documentRouter = Router();

documentRouter.get(
  '/',
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const actor = getActor(req);
    const scope = tenantListOptions(actor);
    if (!scope) {
      res.json([]);
      return;
    }
    const docs = (await records.documents.list(scope)) as ComplianceDocument[];
    res.json(docs);
  })
);

documentRouter.post(
  '/',
  requireRoles(...roleGroups.OPERATIONS, 'AUDITOR_CONSULTANT', 'CLIENT_ADMIN'),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const actor = getActor(req);
    const body = (req.body || {}) as Partial<ComplianceDocument>;
    const organizationId = body.organizationId || actor.organizationId;
    if (organizationId) {
      assertOrganizationAccess(actor, organizationId);
    }
    if (!body.title?.trim() || !body.filename?.trim()) {
      res.status(400).json({ error: 'Document title and filename are required' });
      return;
    }
    const doc: ComplianceDocument = {
      id: body.id || `doc-${randomUUID()}`,
      organizationId,
      title: body.title.trim(),
      category: body.category || 'SOP',
      filename: body.filename.trim(),
      fileSizeKb: Number(body.fileSizeKb) || 256,
      fileType: body.fileType || 'application/pdf',
      uploadedByName: actor.name,
      version: body.version || '1.0',
      isConfidential: body.isConfidential !== false,
      createdAt: body.createdAt || new Date().toISOString()
    };
    const saved = await records.documents.save(doc, { organizationId: doc.organizationId, status: doc.category });
    res.status(201).json(saved);
  })
);
