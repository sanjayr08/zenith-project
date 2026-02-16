import { Router } from 'express';
import * as analyticsController from '../controllers/analytics.controller';
import { protect } from '../middleware/jwt.middleware';
import { adminOnly, staffOrAdmin } from '../middleware/rbac.middleware';

const router = Router();

router.use(protect);

router.get('/dashboard', adminOnly(), analyticsController.getDashboardAnalytics);
router.get('/purchases/summary', staffOrAdmin(), analyticsController.getPurchaseSummary); // Accessible by Staff

export default router;
