import { z } from 'zod';

const dateParser = z
  .string()
  .datetime()
  .or(z.date())
  .optional()
  .transform((value) => {
    if (!value) return undefined;
    const dateValue = value instanceof Date ? value : new Date(value);
    if (isNaN(dateValue.getTime())) {
      throw new Error('createdAt must be a valid date');
    }
    return dateValue;
  });

export const createReviewSchema = z.object({
  bookId: z.string().trim().min(1, 'bookId is required'),
  rating: z
    .number({ invalid_type_error: 'rating must be a number' })
    .int()
    .min(1, 'rating must be at least 1')
    .max(5, 'rating must be at most 5'),
  comment: z.string().trim().max(1000, 'comment is too long').optional(),
  createdAt: dateParser
});

export const listQuerySchema = z.object({
  entity1Id: z.string().trim().min(1, 'entity1Id is required'),
  size: z.coerce.number().int().min(1).max(100).default(20),
  from: z.coerce.number().int().min(0).default(0)
});

export const countsSchema = z.object({
  entity1Ids: z.array(z.string().trim().min(1)).min(1, 'entity1Ids must not be empty')
});

export type CreateReviewInput = z.infer<typeof createReviewSchema>;
export type ListQueryInput = z.infer<typeof listQuerySchema>;
export type CountsInput = z.infer<typeof countsSchema>;
