// @ts-nocheck
import { Router } from 'express';
import * as inventoryController from '../controllers/inventory.controller';
import { protect } from '../middleware/jwt.middleware';
import { adminOnly, staffOrAdmin } from '../middleware/rbac.middleware';

const router = Router();

router.use(protect);

router.get('/status', staffOrAdmin(), inventoryController.getStatus);
router.get('/expiry-risk', adminOnly(), inventoryController.getExpiryRisk);
router.get('/metadata', adminOnly(), inventoryController.getMetadata);
router.post('/purchase', adminOnly(), inventoryController.addBatch);

export default router;
