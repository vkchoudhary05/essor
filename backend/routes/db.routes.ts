import { Router, Request, Response } from 'express';
import { dbManager } from '../db/mysql';
import { readMigrationScripts } from '../db/migrate';
import { requireRoles } from '../middlewares/authorization.middleware';
import { asyncHandler } from './async-handler';

export const dbRouter = Router();

/**
 * GET /api/db/status
 * Returns connection status and diagnostics
 */
dbRouter.get('/status', requireRoles('SUPER_ADMIN'), asyncHandler(async (_req: Request, res: Response) => {
  const status = await dbManager.getStatus();
  res.json(status);
}));

/**
 * POST /api/db/test
 * Tests arbitrary connection credentials (e.g. from Admin UI test form)
 */
dbRouter.post('/test', requireRoles('SUPER_ADMIN'), asyncHandler(async (req: Request, res: Response) => {
  const { host, port, user, password, database } = req.body;

  if (!host || !user || !database) {
    return res.status(400).json({
      success: false,
      message: 'Missing required parameters: host, user, and database are required.'
    });
  }

  const result = await dbManager.testCredentials({
    host,
    port: port ? parseInt(port, 10) : 3306,
    user,
    password,
    database
  });

  return res.json(result);
}));

/**
 * POST /api/db/sync
 * Re-attempts connection with current environment variables
 */
dbRouter.post('/sync', requireRoles('SUPER_ADMIN'), asyncHandler(async (_req: Request, res: Response) => {
  const ok = await dbManager.initPool();
  const status = await dbManager.getStatus();
  return res.json({
    success: ok,
    status
  });
}));

/**
 * GET /api/db/schema-sql
 * Returns the schema for direct copy/paste into Hostinger phpMyAdmin. This is the set of
 * additive migrations the server itself applies, so it matches what the code expects and
 * never drops existing tables (the legacy hostinger_schema.sql did).
 */
dbRouter.get('/schema-sql', requireRoles('SUPER_ADMIN'), asyncHandler(async (_req: Request, res: Response) => {
  const sql = await readMigrationScripts();
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.send(sql);
}));

