import express from 'express';
import { PayPalController } from '../controllers/paypal.controller';
import { protect } from '../middleware/jwt.middleware';

const router = express.Router();
const controller = new PayPalController();

// Protected Routes (User must be logged in)
// Using .bind to preserve 'this' context if methods use class properties
router.post('/subscription/save', protect, (req, res, next) => controller.createSubscription(req, res, next));
router.post('/subscription/cancel', protect, (req, res, next) => controller.cancelSubscription(req, res, next));
router.get('/subscription/status', protect, (req, res, next) => controller.getSubscriptionStatus(req, res, next));

// Public Webhook (Verified by signature in controller)
router.post('/webhook', (req, res, next) => controller.handleWebhook(req, res, next));

export default router;
