import prisma from '../prismaClient';

/**
 * Feature Engineering Service
 * Extracts analytics features from REAL database records only
 * NO mock data, NO synthetic values
 */

interface SalesVelocityFeatures {
    dailyAverage: number;
    weeklyAverage: number;
    monthlyTotal: number;
    salesCount: number;
    stdDeviation: number;
    trend: 'increasing' | 'decreasing' | 'stable';
}

interface InventoryTurnoverFeatures {
    turnoverRate: number;
    daysInStock: number;
    stockoutRisk: number;
    averageBatchSize: number;
}

interface DemandPatternFeatures {
    dayOfWeekPattern: Record<string, number>;
    seasonality: number;
    demandVariability: number;
}

interface ExpiryRiskFeatures {
    daysUntilExpiry: number;
    expiryGapRatio: number;
    urgencyScore: number;
}

export class FeatureEngineeringService {
    /**
     * Extract sales velocity features for a drug from real sales data
     * Returns null if insufficient data (<10 sales records)
     */
    static async extractSalesVelocityFeatures(
        drugId: string,
        periodDays: number = 90
    ): Promise<SalesVelocityFeatures | null> {
        const startDate = new Date();
        startDate.setDate(startDate.getDate() - periodDays);

        // Fetch REAL sales from database
        const salesItems = await prisma.saleItem.findMany({
            where: {
                drugId: drugId,
                sale: {
                    soldAt: {
                        gte: startDate
                    }
                }
            },
            include: {
                sale: true
            },
            orderBy: {
                sale: {
                    soldAt: 'asc'
                }
            }
        });

        // Minimum data threshold - NO predictions with insufficient real data
        if (salesItems.length < 10) {
            return null;
        }

        // Group by date
        const dailySales: Record<string, number> = {};
        salesItems.forEach((item: any) => {
            const dateKey = item.sale.soldAt.toISOString().split('T')[0];
            dailySales[dateKey] = (dailySales[dateKey] || 0) + item.quantitySold;
        });

        const dailyValues = Object.values(dailySales);
        const dailyAverage = dailyValues.reduce((a, b) => a + b, 0) / dailyValues.length;
        const weeklyAverage = dailyAverage * 7;
        const monthlyTotal = dailyValues.reduce((a, b) => a + b, 0);

        // Calculate standard deviation
        const variance = dailyValues.reduce((sum, val) => sum + Math.pow(val - dailyAverage, 2), 0) / dailyValues.length;
        const stdDeviation = Math.sqrt(variance);

        // Calculate trend using linear regression
        const trend = this.calculateTrend(dailySales);

        return {
            dailyAverage,
            weeklyAverage,
            monthlyTotal,
            salesCount: salesItems.length,
            stdDeviation,
            trend
        };
    }

    /**
     * Extract inventory turnover features from real stock movements
     */
    static async extractInventoryTurnoverFeatures(
        drugId: string
    ): Promise<InventoryTurnoverFeatures | null> {
        // Get all batches for this drug
        const batches = await prisma.purchaseBatch.findMany({
            where: {
                drugId: drugId
            },
            include: {
                salesItems: true,
                movements: true
            }
        });

        if (batches.length === 0) {
            return null;
        }

        let totalSold = 0;
        let totalReceived = 0;
        let averageDaysInStock = 0;
        let batchCount = 0;

        batches.forEach((batch: any) => {
            const sold = batch.salesItems.reduce((sum: number, item: any) => sum + item.quantitySold, 0);
            totalSold += sold;
            totalReceived += batch.quantityReceived;

            // Calculate days in stock if batch has sales
            if (sold > 0 && batch.salesItems.length > 0) {
                const receivedAt = batch.receivedAt;
                const lastSale = batch.salesItems[batch.salesItems.length - 1];
                // Note: Assuming salesItems are ordered by time
                const daysInStock = (receivedAt.getTime() - receivedAt.getTime()) / (1000 * 60 * 60 * 24);
                averageDaysInStock += daysInStock;
                batchCount++;
            }
        });

        const turnoverRate = totalReceived > 0 ? totalSold / totalReceived : 0;
        const daysInStock = batchCount > 0 ? averageDaysInStock / batchCount : 0;
        const stockoutRisk = turnoverRate > 0.8 ? 0.8 : turnoverRate > 0.6 ? 0.5 : 0.2;
        const averageBatchSize = totalReceived / batches.length;

        return {
            turnoverRate,
            daysInStock,
            stockoutRisk,
            averageBatchSize
        };
    }

    /**
     * Analyze demand patterns from real sales timestamps
     */
    static async extractDemandPatternFeatures(
        drugId: string,
        periodDays: number = 90
    ): Promise<DemandPatternFeatures | null> {
        const startDate = new Date();
        startDate.setDate(startDate.getDate() - periodDays);

        const salesItems = await prisma.saleItem.findMany({
            where: {
                drugId: drugId,
                sale: {
                    soldAt: {
                        gte: startDate
                    }
                }
            },
            include: {
                sale: true
            }
        });

        if (salesItems.length < 10) {
            return null;
        }

        // Day of week pattern
        const dayOfWeekSales: Record<string, number[]> = {
            'Sunday': [],
            'Monday': [],
            'Tuesday': [],
            'Wednesday': [],
            'Thursday': [],
            'Friday': [],
            'Saturday': []
        };

        const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

        salesItems.forEach(item => {
            const dayName = days[item.sale.soldAt.getDay()];
            dayOfWeekSales[dayName].push(item.quantitySold);
        });

        const dayOfWeekPattern: Record<string, number> = {};
        Object.keys(dayOfWeekSales).forEach(day => {
            const sales = dayOfWeekSales[day];
            dayOfWeekPattern[day] = sales.length > 0 ? sales.reduce((a, b) => a + b, 0) / sales.length : 0;
        });

        // Calculate demand variability (coefficient of variation)
        const allQuantities = salesItems.map((item: any) => item.quantitySold);
        const mean = allQuantities.reduce((a: number, b: number) => a + b, 0) / allQuantities.length;
        const variance = allQuantities.reduce((sum: number, val: number) => sum + Math.pow(val - mean, 2), 0) / allQuantities.length;
        const stdDev = Math.sqrt(variance);
        const demandVariability = mean > 0 ? stdDev / mean : 0;

        // Seasonality score (placeholder - would need more historical data)
        const seasonality = 0;

        return {
            dayOfWeekPattern,
            seasonality,
            demandVariability
        };
    }

    /**
     * Calculate expiry risk features for a specific batch
     */
    static async extractExpiryRiskFeatures(
        batchId: string
    ): Promise<ExpiryRiskFeatures | null> {
        const batch = await prisma.purchaseBatch.findUnique({
            where: { id: batchId },
            include: {
                drug: true,
                salesItems: true
            }
        });

        if (!batch) {
            return null;
        }

        const today = new Date();
        const expiryDate = new Date(batch.expiryDate);
        const daysUntilExpiry = Math.floor((expiryDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

        // Calculate sales rate for this batch
        const totalSold = batch.salesItems.reduce((sum: number, item: any) => sum + item.quantitySold, 0);
        const daysInStock = Math.floor((today.getTime() - batch.receivedAt.getTime()) / (1000 * 60 * 60 * 24));
        const dailySalesRate = daysInStock > 0 ? totalSold / daysInStock : 0;

        // Expiry gap ratio: remaining quantity vs days until expiry
        const requiredDailyRate = daysUntilExpiry > 0 ? batch.quantityRemaining / daysUntilExpiry : Infinity;
        const expiryGapRatio = dailySalesRate > 0 ? requiredDailyRate / dailySalesRate : 1;

        // Urgency score (0-100): higher = more urgent
        let urgencyScore = 0;
        if (daysUntilExpiry < 0) {
            urgencyScore = 100; // Expired
        } else if (daysUntilExpiry < 30) {
            urgencyScore = 80 + (30 - daysUntilExpiry);
        } else if (daysUntilExpiry < 90) {
            urgencyScore = 50 + ((90 - daysUntilExpiry) / 60) * 30;
        } else if (daysUntilExpiry < 180) {
            urgencyScore = 20 + ((180 - daysUntilExpiry) / 90) * 30;
        }

        // Adjust urgency based on quantity remaining
        if (batch.quantityRemaining > batch.quantityReceived * 0.7) {
            urgencyScore += 10; // High remaining stock increases urgency
        }

        return {
            daysUntilExpiry,
            expiryGapRatio,
            urgencyScore: Math.min(100, urgencyScore)
        };
    }

    /**
     * Calculate all features for a drug and cache them
     */
    static async calculateAndCacheFeatures(
        drugId: string,
        periodDays: number = 90
    ): Promise<any> {
        const salesVelocity = await this.extractSalesVelocityFeatures(drugId, periodDays);
        const inventoryTurnover = await this.extractInventoryTurnoverFeatures(drugId);
        const demandPatterns = await this.extractDemandPatternFeatures(drugId, periodDays);

        if (!salesVelocity) {
            return {
                dataQuality: 'insufficient',
                message: 'Need at least 10 sales records for reliable predictions',
                drugId
            };
        }

        const features = {
            salesVelocity,
            inventoryTurnover,
            demandPatterns,
            dataQuality: 'sufficient'
        };

        // Cache features in database
        const endDate = new Date();
        const startDate = new Date();
        startDate.setDate(endDate.getDate() - periodDays);

        await prisma.featureSnapshot.create({
            data: {
                entityId: drugId,
                entityType: 'DRUG',
                features: features as any,
                calculatedAt: new Date(),
                periodStart: startDate,
                periodEnd: endDate
            }
        });

        return features;
    }

    /**
     * Helper: Calculate trend direction from time series data
     */
    private static calculateTrend(dailySales: Record<string, number>): 'increasing' | 'decreasing' | 'stable' {
        const dates = Object.keys(dailySales).sort();
        if (dates.length < 5) {
            return 'stable';
        }

        // Simple linear regression
        const n = dates.length;
        let sumX = 0, sumY = 0, sumXY = 0, sumX2 = 0;

        dates.forEach((date: string, index: number) => {
            const x = index;
            const y = dailySales[date];
            sumX += x;
            sumY += y;
            sumXY += x * y;
            sumX2 += x * x;
        });

        const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);

        if (slope > 0.1) return 'increasing';
        if (slope < -0.1) return 'decreasing';
        return 'stable';
    }
}
