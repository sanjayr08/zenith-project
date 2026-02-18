/**
 * Admin Routes
 * Protected endpoints for admin users to manage email logs and system settings
 */

import { Router } from 'express';
import * as adminController from '../controllers/admin.controller';
import { protect } from '../middleware/jwt.middleware';
import { adminOnly } from '../middleware/rbac.middleware';

const router = Router();

// All routes require authentication and ADMIN role
router.use(protect);
router.use(adminOnly());

// Email Log Management
router.get('/email-logs', adminController.getEmailLogs);
router.get('/email-logs/stats', adminController.getEmailStats);
router.get('/email-logs/templates', adminController.getEmailTemplateStats);
router.get('/email-logs/failed', adminController.getFailedEmails);
router.get('/email-logs/retryable', adminController.getRetryableEmails);
router.get('/email-logs/:id', adminController.getEmailLogById);

// Email Retry Operations
router.post('/email-logs/:id/retry', adminController.retryEmailLog);
router.post('/email-logs/retry/trigger', adminController.triggerEmailRetry);

// Dashboard Summary
router.get('/dashboard-summary', adminController.getAdminDashboardSummary);

export default router;
