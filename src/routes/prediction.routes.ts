import { Router } from 'express';
import {
    getDemandForecast,
    getReorderRecommendations,
    getExpiryRisk,
    getProfitTrend,
    getDrugFeatures,
    getAllPredictionsForDrug,
    recordActualValue,
    getPredictionsDashboard,
    triggerRetraining
} from '../controllers/prediction.controller';
import { protect } from '../middleware/jwt.middleware';
import { requireRole } from '../middleware/rbac.middleware';
import { Role } from '@prisma/client';

const router = Router();

// Protect all prediction routes
router.use(protect);

// Dashboard overview
router.get('/dashboard', getPredictionsDashboard);

// Demand forecasting
router.get('/demand/:drugId', getDemandForecast);

// Reorder recommendations
router.get('/reorder', getReorderRecommendations);

// Expiry risk analysis
router.get('/expiry-risk', getExpiryRisk);

// Profit trend prediction
router.get('/profit-trend/:drugId', getProfitTrend);

// Feature extraction
router.get('/features/:drugId', getDrugFeatures);

// Get all predictions for a drug
router.get('/drug/:drugId', getAllPredictionsForDrug);

// Record actual value (for accuracy tracking)
router.post('/actual/:predictionId', recordActualValue);

// Critical administration: Trigger retraining (Admin only)
router.post('/train', requireRole([Role.ADMIN]), triggerRetraining);

export default router;
