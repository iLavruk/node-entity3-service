import { Router } from 'express';
import { countReviews, createReview, listReviews } from '../controllers/reviewController';

const router = Router();

router.post('/entity3', createReview);
router.get('/entity3', listReviews);
router.post('/entity3/_counts', countReviews);

export default router;
