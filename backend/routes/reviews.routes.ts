import { Router, Request, Response } from 'express';
import { asyncHandler } from './async-handler';
import { GoogleReviewsService } from '../services/googleReviews.service';

export const reviewsRouter = Router();

// Public: the home page shows the business's Google rating and latest reviews. Google's Places
// policies do not allow storing review content, so responses are not cached anywhere.
reviewsRouter.get(
  '/google',
  asyncHandler(async (_req: Request, res: Response) => {
    const payload = await GoogleReviewsService.getReviews();
    res.setHeader('Cache-Control', 'no-store');
    res.json(payload);
  })
);
