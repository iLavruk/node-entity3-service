import { Schema, model, Document } from 'mongoose';

export interface ReviewAttrs {
  bookId: string;
  rating: number;
  comment?: string;
  createdAt?: Date;
}

export interface ReviewDocument extends Document {
  bookId: string;
  rating: number;
  comment?: string;
  createdAt: Date;
}

const reviewSchema = new Schema<ReviewDocument>(
  {
    bookId: { type: String, required: true, index: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String },
    createdAt: { type: Date, default: Date.now }
  },
  { versionKey: false }
);

reviewSchema.index({ bookId: 1, createdAt: -1 });

export const ReviewModel = model<ReviewDocument>('Review', reviewSchema);
