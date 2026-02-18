
import { Router } from 'express';
import { SalesController } from '../controllers/sales.controller';
import { protect } from '../middleware/jwt.middleware';

const router = Router();

// Protect all routes
router.use(protect);

router.get('/analytics', SalesController.getAnalytics);
router.get('/history', SalesController.getHistory);
router.post('/', SalesController.createSale);

export default router;
