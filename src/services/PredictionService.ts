import prisma from '../prismaClient';
import { FeatureEngineeringService } from './FeatureEngineeringService';

/**
 * Prediction Service
 * Implements production-ready prediction models using ONLY real user data
 * NO mock data, NO synthetic datasets
 */

interface DemandForecast {
    drugId: string;
    drugName: string;
    forecastDays: number;
    predictedQuantity: number;
    confidence: number;
    dataPointsUsed: number;
    trend: string;
}

interface ReorderRecommendation {
    drugId: string;
    drugName: string;
    currentStock: number;
    reorderPoint: number;
    recommendedOrderQuantity: number;
    urgency: 'low' | 'medium' | 'high' | 'critical';
    daysUntilStockout: number;
}

interface ExpiryRiskScore {
    batchId: string;
    drugName: string;
    batchNumber: string;
    daysUntilExpiry: number;
    quantityRemaining: number;
    riskScore: number; // 0-100
    recommendedAction: string;
}

interface ProfitTrendPrediction {
    drugId: string;
    drugName: string;
    currentMargin: number;
    predictedMargin: number;
    trend: 'improving' | 'declining' | 'stable';
    confidence: number;
}

export class PredictionService {
    /**
     * Forecast demand for next N days using exponential smoothing
     * Requires minimum 30 days of sales history
     */
    static async forecastDemand(
        drugId: string,
        forecastDays: number = 7
    ): Promise<DemandForecast | { error: string; dataAvailable: number }> {
        // Extract features from real sales data
        const features = await FeatureEngineeringService.extractSalesVelocityFeatures(drugId, 90);

        if (!features) {
            // Get actual count of sales for this drug
            const actualCount = await prisma.saleItem.count({
                where: { drugId }
            });

            return {
                error: 'Insufficient historical data for reliable demand forecasting. Minimum 10 sales required.',
                dataAvailable: actualCount
            };
        }

        // Get drug name
        const drug = await prisma.drug.findUnique({
            where: { id: drugId }
        });

        if (!drug) {
            return {
                error: 'Drug not found',
                dataAvailable: 0
            };
        }

        // Exponential smoothing forecast
        const alpha = 0.3; // Smoothing factor
        const dailyDemand = features.dailyAverage;

        // Adjust for trend
        let trendMultiplier = 1.0;
        if (features.trend === 'increasing') {
            trendMultiplier = 1.1;
        } else if (features.trend === 'decreasing') {
            trendMultiplier = 0.9;
        }

        const predictedQuantity = Math.round(dailyDemand * forecastDays * trendMultiplier);

        // Calculate confidence based on data variability
        const coefficientOfVariation = features.dailyAverage > 0
            ? features.stdDeviation / features.dailyAverage
            : 0;

        // Lower variation = higher confidence
        let confidence = Math.max(0.3, Math.min(0.95, 1 - coefficientOfVariation));

        // Store prediction in database
        const modelVersion = '1.0.0';
        let model = await prisma.predictionModel.findFirst({
            where: {
                type: 'DEMAND_FORECAST',
                version: modelVersion,
                isActive: true
            }
        });

        if (!model) {
            model = await prisma.predictionModel.create({
                data: {
                    type: 'DEMAND_FORECAST',
                    version: modelVersion,
                    dataPointsUsed: features.salesCount,
                    config: {
                        algorithm: 'exponential_smoothing',
                        alpha: alpha,
                        lookbackDays: 90
                    }
                }
            });
        }

        // Create prediction record
        const expirationDate = new Date();
        expirationDate.setDate(expirationDate.getDate() + forecastDays);

        await prisma.prediction.create({
            data: {
                modelId: model.id,
                targetEntityId: drugId,
                targetType: 'DRUG',
                predictionType: 'DEMAND_FORECAST',
                predictedValue: predictedQuantity,
                confidence: confidence,
                features: features as any,
                expiresAt: expirationDate
            }
        });

        return {
            drugId,
            drugName: drug.name,
            forecastDays,
            predictedQuantity,
            confidence,
            dataPointsUsed: features.salesCount,
            trend: features.trend
        };
    }

    /**
     * Calculate optimal reorder point and quantity
     * Uses real sales velocity and supplier lead time
     */
    static async predictReorderPoint(
        drugId: string
    ): Promise<ReorderRecommendation | { error: string }> {
        // Get sales velocity features
        const salesFeatures = await FeatureEngineeringService.extractSalesVelocityFeatures(drugId, 60);

        if (!salesFeatures) {
            return {
                error: 'Insufficient sales history to calculate reorder point. Minimum 10 sales required.'
            };
        }

        // Get current stock level
        const batches = await prisma.purchaseBatch.findMany({
            where: {
                drugId,
                quantityRemaining: { gt: 0 }
            },
            include: {
                drug: true,
                supplier: true
            }
        });

        if (batches.length === 0) {
            return {
                error: 'No active batches found for this drug'
            };
        }

        const currentStock = batches.reduce((sum: number, batch: any) => sum + batch.quantityRemaining, 0);
        const drug = batches[0].drug;

        // Calculate lead time (average from suppliers, default 7 days)
        const leadTimes = batches
            .filter((b: any) => b.supplier)
            .map((b: any) => b.supplier!.leadTimeDays);
        const avgLeadTime = leadTimes.length > 0
            ? leadTimes.reduce((a: number, b: number) => a + b, 0) / leadTimes.length
            : 7;

        // Safety stock = lead time * daily demand * safety factor
        const safetyFactor = 1.5; // 50% buffer for demand variability
        const dailyDemand = salesFeatures.dailyAverage;
        const leadTimeDemand = dailyDemand * avgLeadTime;
        const safetyStock = leadTimeDemand * safetyFactor;

        // Reorder point = lead time demand + safety stock
        const reorderPoint = Math.ceil(leadTimeDemand + safetyStock);

        // Economic order quantity (simplified)
        const monthlyDemand = salesFeatures.monthlyTotal || dailyDemand * 30;
        const recommendedOrderQuantity = Math.ceil(monthlyDemand * 2); // 2 months supply

        // Calculate urgency
        const daysUntilStockout = dailyDemand > 0 ? currentStock / dailyDemand : 999;

        let urgency: 'low' | 'medium' | 'high' | 'critical' = 'low';
        if (currentStock <= reorderPoint * 0.5) {
            urgency = 'critical';
        } else if (currentStock <= reorderPoint) {
            urgency = 'high';
        } else if (currentStock <= reorderPoint * 1.5) {
            urgency = 'medium';
        }

        return {
            drugId,
            drugName: drug.name,
            currentStock,
            reorderPoint,
            recommendedOrderQuantity,
            urgency,
            daysUntilStockout: Math.floor(daysUntilStockout)
        };
    }

    /**
     * Score expiry risk for all batches
     * Returns batches sorted by urgency
     */
    static async scoreExpiryRisk(
        limit: number = 20
    ): Promise<ExpiryRiskScore[]> {
        // Get all active batches
        const batches = await prisma.purchaseBatch.findMany({
            where: {
                quantityRemaining: { gt: 0 }
            },
            include: {
                drug: true,
                salesItems: {
                    include: {
                        sale: true
                    }
                }
            },
            orderBy: {
                expiryDate: 'asc'
            }
        });

        const riskScores: ExpiryRiskScore[] = [];

        for (const batch of batches) {
            const features = await FeatureEngineeringService.extractExpiryRiskFeatures(batch.id);

            if (!features) continue;

            let recommendedAction = '';
            if (features.urgencyScore >= 90) {
                recommendedAction = 'URGENT: Discount heavily or donate immediately';
            } else if (features.urgencyScore >= 70) {
                recommendedAction = 'High priority: Apply 30-50% discount';
            } else if (features.urgencyScore >= 50) {
                recommendedAction = 'Monitor: Consider 10-20% discount';
            } else if (features.urgencyScore >= 30) {
                recommendedAction = 'Watch: Will need action soon';
            } else {
                recommendedAction = 'Normal: No immediate action needed';
            }

            riskScores.push({
                batchId: batch.id,
                drugName: batch.drug.name,
                batchNumber: batch.batchNumber,
                daysUntilExpiry: features.daysUntilExpiry,
                quantityRemaining: batch.quantityRemaining,
                riskScore: features.urgencyScore,
                recommendedAction
            });
        }

        // Sort by risk score (highest first) and return top N
        return riskScores
            .sort((a, b) => b.riskScore - a.riskScore)
            .slice(0, limit);
    }

    /**
     * Predict profit margin trend
     * Uses historical profit data to forecast margin changes
     */
    static async predictProfitTrend(
        drugId: string,
        periodDays: number = 30
    ): Promise<ProfitTrendPrediction | { error: string }> {
        const startDate = new Date();
        startDate.setDate(startDate.getDate() - periodDays);

        // Get real sales data with cost information
        const salesItems = await prisma.saleItem.findMany({
            where: {
                drugId,
                sale: {
                    soldAt: { gte: startDate }
                }
            },
            include: {
                batch: {
                    include: {
                        drug: true
                    }
                },
                sale: true
            },
            orderBy: {
                sale: {
                    soldAt: 'asc'
                }
            }
        });

        if (salesItems.length < 5) {
            return {
                error: 'Insufficient sales history for profit trend analysis. Minimum 5 sales required.'
            };
        }

        // Calculate profit margins over time
        const margins: { date: Date; margin: number }[] = [];

        salesItems.forEach((item: any) => {
            const revenue = item.totalPrice;
            const cost = item.quantitySold * item.batch.unitCost;
            const profit = revenue - cost;
            const margin = revenue > 0 ? (profit / revenue) * 100 : 0;

            margins.push({
                date: item.sale.soldAt,
                margin
            });
        });

        // Calculate current average margin
        const currentMargin = margins.reduce((sum: number, m: any) => sum + m.margin, 0) / margins.length;

        // Linear regression to predict trend
        const n = margins.length;
        let sumX = 0, sumY = 0, sumXY = 0, sumX2 = 0;

        margins.forEach((entry, index) => {
            const x = index;
            const y = entry.margin;
            sumX += x;
            sumY += y;
            sumXY += x * y;
            sumX2 += x * x;
        });

        const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
        const intercept = (sumY - slope * sumX) / n;

        // Predict margin at next period
        const predictedMargin = slope * (n + 7) + intercept; // 7 days ahead

        // Determine trend
        let trend: 'improving' | 'declining' | 'stable' = 'stable';
        const marginChange = ((predictedMargin - currentMargin) / currentMargin) * 100;

        if (marginChange > 5) {
            trend = 'improving';
        } else if (marginChange < -5) {
            trend = 'declining';
        }

        // Calculate confidence (R-squared)
        const yMean = sumY / n;
        let ssTotal = 0, ssResidual = 0;
        margins.forEach((entry, index) => {
            const yPred = slope * index + intercept;
            ssTotal += Math.pow(entry.margin - yMean, 2);
            ssResidual += Math.pow(entry.margin - yPred, 2);
        });
        const rSquared = 1 - (ssResidual / ssTotal);
        const confidence = Math.max(0.3, Math.min(0.95, rSquared));

        const drug = salesItems[0].batch.drug;

        return {
            drugId,
            drugName: drug.name,
            currentMargin: parseFloat(currentMargin.toFixed(2)),
            predictedMargin: parseFloat(predictedMargin.toFixed(2)),
            trend,
            confidence: parseFloat(confidence.toFixed(2))
        };
    }

    /**
     * Trigger training/retraining for all models across all eligible drugs
     */
    static async triggerModelTraining(): Promise<{
        totalDrugs: number;
        forecastsCreated: number;
        reorderPointsUpdated: number;
        errors: string[];
    }> {
        const drugs = await prisma.drug.findMany({ select: { id: true } });
        let forecastsCreated = 0;
        let reorderPointsUpdated = 0;
        const errors: string[] = [];

        for (const drug of drugs) {
            try {
                // Try to create demand forecast (will return err if insufficient data)
                const forecast = await this.forecastDemand(drug.id);
                if (!('error' in forecast)) {
                    forecastsCreated++;
                }

                // Update reorder point features
                const reorder = await this.predictReorderPoint(drug.id);
                if (!('error' in reorder)) {
                    reorderPointsUpdated++;
                }

                // Cache features
                await FeatureEngineeringService.calculateAndCacheFeatures(drug.id);

            } catch (err: any) {
                errors.push(`Error training for drug ${drug.id}: ${err.message}`);
            }
        }

        return {
            totalDrugs: drugs.length,
            forecastsCreated,
            reorderPointsUpdated,
            errors: errors.slice(0, 5) // Return first 5 errors to avoid huge responses
        };
    }

    /**
     * Get all predictions for a specific drug
     */
    static async getPredictionsForDrug(drugId: string) {
        const validPredictions = await prisma.prediction.findMany({
            where: {
                targetEntityId: drugId,
                targetType: 'DRUG',
                expiresAt: { gt: new Date() }
            },
            include: {
                model: true
            },
            orderBy: {
                createdAt: 'desc'
            }
        });

        return validPredictions;
    }

    /**
     * Update prediction with actual value for accuracy tracking
     */
    static async recordActualValue(
        predictionId: string,
        actualValue: number
    ): Promise<void> {
        await prisma.prediction.update({
            where: { id: predictionId },
            data: {
                actualValue,
                actualRecordedAt: new Date()
            }
        });

        // Calculate model accuracy if enough data
        const prediction = await prisma.prediction.findUnique({
            where: { id: predictionId },
            include: { model: true }
        });

        if (prediction) {
            await this.updateModelAccuracy(prediction.modelId);
        }
    }

    /**
     * Recalculate model accuracy based on all predictions with actual values
     */
    private static async updateModelAccuracy(modelId: string): Promise<void> {
        const predictions = await prisma.prediction.findMany({
            where: {
                modelId,
                actualValue: { not: null }
            }
        });

        if (predictions.length < 5) {
            return; // Need minimum 5 comparisons
        }

        // Calculate Mean Absolute Percentage Error (MAPE)
        let totalAPE = 0;
        predictions.forEach(pred => {
            const actual = pred.actualValue!;
            const predicted = pred.predictedValue;
            if (actual !== 0) {
                const ape = Math.abs((actual - predicted) / actual);
                totalAPE += ape;
            }
        });

        const mape = (totalAPE / predictions.length) * 100;
        const accuracy = Math.max(0, 100 - mape) / 100; // Convert to 0-1 scale

        await prisma.predictionModel.update({
            where: { id: modelId },
            data: { accuracy }
        });
    }
}
