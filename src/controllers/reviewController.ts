import { Request, Response, NextFunction } from 'express';
import { ReviewModel } from '../models/review';
import { verifyBookExists } from '../services/bookService';
import { countsSchema, createReviewSchema, listQuerySchema } from '../validation/reviewSchemas';

const formatZodError = (error: any) =>
  error.errors?.map((e: any) => `${e.path.join('.')}: ${e.message}`) || ['Invalid request'];

export const createReview = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = createReviewSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: 'Validation failed', errors: formatZodError(parsed.error) });
    }

    const payload = parsed.data;
    const bookExists = await verifyBookExists(payload.bookId);
    if (!bookExists) {
      return res.status(404).json({ message: 'Related book not found' });
    }

    const review = await ReviewModel.create({
      bookId: payload.bookId,
      rating: payload.rating,
      comment: payload.comment,
      createdAt: payload.createdAt || new Date()
    });

    return res.status(201).json(review);
  } catch (error) {
    return next(error);
  }
};

export const listReviews = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = listQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      return res.status(400).json({ message: 'Validation failed', errors: formatZodError(parsed.error) });
    }

    const { entity1Id, size, from } = parsed.data;
    const items = await ReviewModel.find({ bookId: entity1Id })
      .sort({ createdAt: -1 })
      .skip(from)
      .limit(size)
      .lean();

    return res.status(200).json(items);
  } catch (error) {
    return next(error);
  }
};

export const countReviews = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = countsSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: 'Validation failed', errors: formatZodError(parsed.error) });
    }

    const { entity1Ids } = parsed.data;
    const initialCounts = entity1Ids.reduce<Record<string, number>>((acc, id) => {
      acc[id] = 0;
      return acc;
    }, {});

    const aggregation = await ReviewModel.aggregate<{ _id: string; count: number }>([
      { $match: { bookId: { $in: entity1Ids } } },
      { $group: { _id: '$bookId', count: { $sum: 1 } } }
    ]);

    aggregation.forEach((item) => {
      initialCounts[item._id] = item.count;
    });

    return res.status(200).json(initialCounts);
  } catch (error) {
    return next(error);
  }
};
