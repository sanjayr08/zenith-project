import { Request, Response } from 'express';
import { PredictionService } from '../services/PredictionService';
import { FeatureEngineeringService } from '../services/FeatureEngineeringService';
import { catchAsync } from '../utils/catchAsync';

/**
 * Prediction Controller
 * Handles all prediction API endpoints using ONLY real user data
 */

/**
 * GET /api/predictions/demand/:drugId
 * Forecast demand for next N days
 */
export const getDemandForecast = catchAsync(async (req: Request, res: Response) => {
    const { drugId } = req.params;
    const forecastDays = parseInt(req.query.days as string) || 7;

    const forecast = await PredictionService.forecastDemand(drugId, forecastDays);

    // Check if it's an error response
    if ('error' in forecast) {
        return res.status(200).json({
            status: 'insufficient_data',
            message: forecast.error,
            data: {
                dataAvailable: forecast.dataAvailable,
                minimumRequired: 10
            }
        });
    }

    res.status(200).json({
        status: 'success',
        data: forecast
    });
});

/**
 * GET /api/predictions/reorder
 * Get reorder recommendations for all drugs or specific drug
 */
export const getReorderRecommendations = catchAsync(async (req: Request, res: Response) => {
    const { drugId } = req.query;

    if (drugId) {
        const recommendation = await PredictionService.predictReorderPoint(drugId as string);

        if ('error' in recommendation) {
            return res.status(200).json({
                status: 'insufficient_data',
                message: recommendation.error
            });
        }

        return res.status(200).json({
            status: 'success',
            data: recommendation
        });
    }

    // Get all drugs and calculate reorder for each
    const drugs = await require('../prismaClient').default.drug.findMany({
        select: { id: true }
    });

    const recommendations = [];
    for (const drug of drugs) {
        const rec = await PredictionService.predictReorderPoint(drug.id);
        if (!('error' in rec)) {
            recommendations.push(rec);
        }
    }

    // Sort by urgency
    const urgencyOrder = { critical: 0, high: 1, medium: 2, low: 3 };
    recommendations.sort((a, b) => urgencyOrder[a.urgency] - urgencyOrder[b.urgency]);

    res.status(200).json({
        status: 'success',
        data: {
            recommendations,
            totalDrugs: drugs.length,
            drugsWithRecommendations: recommendations.length
        }
    });
});

/**
 * GET /api/predictions/expiry-risk
 * Get batches at risk of expiry, sorted by urgency
 */
export const getExpiryRisk = catchAsync(async (req: Request, res: Response) => {
    const limit = parseInt(req.query.limit as string) || 20;

    const riskScores = await PredictionService.scoreExpiryRisk(limit);

    res.status(200).json({
        status: 'success',
        data: {
            riskBatches: riskScores,
            totalAnalyzed: riskScores.length
        }
    });
});

/**
 * GET /api/predictions/profit-trend/:drugId
 * Predict profit margin trend for a drug
 */
export const getProfitTrend = catchAsync(async (req: Request, res: Response) => {
    const { drugId } = req.params;
    const periodDays = parseInt(req.query.period as string) || 30;

    const trend = await PredictionService.predictProfitTrend(drugId, periodDays);

    if ('error' in trend) {
        return res.status(200).json({
            status: 'insufficient_data',
            message: trend.error
        });
    }

    res.status(200).json({
        status: 'success',
        data: trend
    });
});

/**
 * GET /api/predictions/features/:drugId
 * Get computed features for a drug
 */
export const getDrugFeatures = catchAsync(async (req: Request, res: Response) => {
    const { drugId } = req.params;
    const periodDays = parseInt(req.query.period as string) || 90;

    const features = await FeatureEngineeringService.calculateAndCacheFeatures(drugId, periodDays);

    if (features.dataQuality === 'insufficient') {
        return res.status(200).json({
            status: 'insufficient_data',
            message: features.message,
            data: {
                drugId: features.drugId
            }
        });
    }

    res.status(200).json({
        status: 'success',
        data: features
    });
});

/**
 * GET /api/predictions/drug/:drugId
 * Get all valid predictions for a drug
 */
export const getAllPredictionsForDrug = catchAsync(async (req: Request, res: Response) => {
    const { drugId } = req.params;

    const predictions = await PredictionService.getPredictionsForDrug(drugId);

    res.status(200).json({
        status: 'success',
        data: {
            predictions,
            count: predictions.length
        }
    });
});

/**
 * POST /api/predictions/actual/:predictionId
 * Record actual value for a prediction (for accuracy tracking)
 */
export const recordActualValue = catchAsync(async (req: Request, res: Response) => {
    const { predictionId } = req.params;
    const { actualValue } = req.body;

    if (typeof actualValue !== 'number') {
        return res.status(400).json({
            status: 'error',
            message: 'actualValue must be a number'
        });
    }

    await PredictionService.recordActualValue(predictionId, actualValue);

    res.status(200).json({
        status: 'success',
        message: 'Actual value recorded successfully'
    });
});

/**
 * POST /api/predictions/train
 * Trigger manual retraining of all prediction models
 */
export const triggerRetraining = catchAsync(async (req: Request, res: Response) => {
    const results = await PredictionService.triggerModelTraining();

    res.status(200).json({
        status: 'success',
        message: 'Model retraining completed',
        data: results
    });
});

/**
 * GET /api/predictions/dashboard
 * Get comprehensive analytics dashboard with all predictions
 */
export const getPredictionsDashboard = catchAsync(async (req: Request, res: Response) => {
    // Get top expiry risks
    const expiryRisks = await PredictionService.scoreExpiryRisk(10);

    // Get drugs that need reordering (simplified - get first 5 drugs)
    const drugs = await require('../prismaClient').default.drug.findMany({
        take: 5,
        select: { id: true }
    });

    const reorderRecommendations = [];
    for (const drug of drugs) {
        const rec = await PredictionService.predictReorderPoint(drug.id);
        if (!('error' in rec) && (rec.urgency === 'high' || rec.urgency === 'critical')) {
            reorderRecommendations.push(rec);
        }
    }

    res.status(200).json({
        status: 'success',
        data: {
            expiryRisks: expiryRisks.slice(0, 5),
            reorderAlerts: reorderRecommendations,
            summary: {
                criticalExpiryBatches: expiryRisks.filter(r => r.riskScore > 80).length,
                urgentReorders: reorderRecommendations.filter(r => r.urgency === 'critical').length
            }
        }
    });
});
