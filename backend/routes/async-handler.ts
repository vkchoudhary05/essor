import { NextFunction, Request, RequestHandler, Response } from 'express';

/** Express 4 does not forward rejected handler promises by itself. */
export const asyncHandler = (handler: (req: Request, res: Response, next: NextFunction) => unknown): RequestHandler =>
  (req, res, next) => { Promise.resolve(handler(req, res, next)).catch(next); };
