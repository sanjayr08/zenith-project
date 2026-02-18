/**
 * Analytics Email Job
 * Scheduled to run weekly (Monday at 9 AM) to send summary emails to admins
 */

import cron from 'node-cron';
import prisma from '../prismaClient';
import EmailService from '../services/EmailService';
import { analyticsDigestTemplate, AnalyticsDigestData } from '../templates/analyticsDigest';

class AnalyticsEmailJob {
  private isRunning = false;

  /**
   * Schedule the analytics email job
   * Runs every Monday at 9 AM (0 9 * * 1)
   */
  public scheduleWeeklyDigest(): void {
    // Cron pattern: Minute Hour DayOfMonth Month DayOfWeek
    // 0 9 * * 1 = Every Monday at 9:00 AM
    const task = cron.schedule('0 9 * * 1', async () => {
      await this.sendWeeklyDigest();
    });

    console.log('[AnalyticsEmailJob] Weekly digest scheduled for Mondays at 9 AM');
  }

  /**
   * Send weekly analytics digest email to all admins
   */
  private async sendWeeklyDigest(): Promise<void> {
    if (this.isRunning) {
      console.warn('[AnalyticsEmailJob] Weekly digest already running, skipping');
      return;
    }

    this.isRunning = true;

    try {
      const data = await this.generateAnalytics();

      if (!data) {
        console.log('[AnalyticsEmailJob] No data to send');
        return;
      }

      const html = analyticsDigestTemplate(data);

      await EmailService.sendToAdmins(
        '📊 Weekly Analytics Digest - Pharmacy Summary',
        html,
        'analyticsDigest'
      );

      console.log('[AnalyticsEmailJob] Weekly digest sent successfully');
    } catch (error) {
      console.error('[AnalyticsEmailJob] Error sending weekly digest:', error);
    } finally {
      this.isRunning = false;
    }
  }

  /**
   * Generate analytics data for the past week
   */
  private async generateAnalytics(): Promise<AnalyticsDigestData | null> {
    try {
      const now = new Date();
      const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

      // Get sales for the week
      const weeklySales = await prisma.sale.findMany({
        where: {
          soldAt: {
            gte: sevenDaysAgo,
          },
        },
        include: {
          items: true,
        },
      });

      if (weeklySales.length === 0) {
        return null;
      }

      // Get sales for 30 days for comparison
      const monthlySales = await prisma.sale.findMany({
        where: {
          soldAt: {
            gte: thirtyDaysAgo,
          },
        },
        include: {
          items: true,
        },
      });

      // Calculate metrics
      const totalRevenue = weeklySales.reduce((sum, sale) => sum + sale.totalAmount, 0);
      const totalUnits = weeklySales.reduce(
        (sum, sale) => sum + sale.items.reduce((itemSum, item) => itemSum + item.quantitySold, 0),
        0
      );
      const totalTransactions = weeklySales.length;
      const averageTransactionValue = totalTransactions > 0 ? totalRevenue / totalTransactions : 0;

      // Get daily data
      const dailyData = this.aggregateDailyData(weeklySales);

      // Get top selling drugs
      const topSellingDrugs = await this.getTopSellingDrugs(weeklySales);

      // Get expiry risks
      const expiryRisks = await this.getExpiryRisks();

      // Get reorder recommendations
      const reorderRecommendations = await this.getReorderRecommendations();

      // Calculate inventory metrics
      const monthlyRevenue = monthlySales.reduce((sum, sale) => sum + sale.totalAmount, 0);
      const inventoryTurnover = monthlyRevenue > 0 ? totalRevenue / monthlyRevenue : 0;

      // Calculate waste percentage (simplified)
      const expiredCount = expiryRisks.filter(r => r.criticalCount > 0).length;
      const wastePercentage =
        weeklySales.length > 0 ? (expiredCount / weeklySales.length) * 100 : 0;

      // Find best day of week
      const bestDayOfWeek = this.getBestDayOfWeek(dailyData);

      return {
        period: {
          startDate: sevenDaysAgo.toLocaleDateString(),
          endDate: now.toLocaleDateString(),
        },
        salesSummary: {
          totalRevenue,
          totalUnits,
          totalTransactions,
          dailyData,
        },
        topSellingDrugs,
        expiryRisks,
        reorderRecommendations,
        metrics: {
          averageTransactionValue,
          bestSdayOfWeek: bestDayOfWeek,
          inventoryTurnover,
          wastePercentage: Math.min(wastePercentage, 100),
        },
      };
    } catch (error) {
      console.error('[AnalyticsEmailJob] Error generating analytics:', error);
      return null;
    }
  }

  /**
   * Aggregate sales by day
   */
  private aggregateDailyData(sales: any[]) {
    const dailyMap: Record<string, any> = {};

    for (const sale of sales) {
      const date = sale.soldAt.toLocaleDateString();
      if (!dailyMap[date]) {
        dailyMap[date] = {
          date,
          revenue: 0,
          itemsSold: 0,
          transactionCount: 0,
        };
      }
      dailyMap[date].revenue += sale.totalAmount;
      dailyMap[date].itemsSold += sale.items.reduce(
        (sum: number, item: any) => sum + item.quantitySold,
        0
      );
      dailyMap[date].transactionCount += 1;
    }

    return Object.values(dailyMap);
  }

  /**
   * Get top selling drugs
   */
  private async getTopSellingDrugs(sales: any[]) {
    const drugMap: Record<string, any> = {};

    for (const sale of sales) {
      for (const item of sale.items) {
        if (!drugMap[item.drugId]) {
          const drug = await prisma.drug.findUnique({
            where: { id: item.drugId },
          });
          drugMap[item.drugId] = {
            name: drug?.name || 'Unknown',
            unitsSold: 0,
            revenue: 0,
          };
        }
        drugMap[item.drugId].unitsSold += item.quantitySold;
        drugMap[item.drugId].revenue += item.totalPrice;
      }
    }

    return Object.values(drugMap)
      .sort((a: any, b: any) => b.revenue - a.revenue)
      .slice(0, 10);
  }

  /**
   * Get expiry risks
   */
  private async getExpiryRisks() {
    const batches = await prisma.purchaseBatch.findMany({
      where: {
        quantityRemaining: { gt: 0 },
        expiryDate: { lt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) }, // Next 30 days
      },
      include: {
        drug: true,
      },
    });

    const drugMap: Record<string, any> = {};

    for (const batch of batches) {
      if (!drugMap[batch.drugId]) {
        drugMap[batch.drugId] = {
          drugName: batch.drug.name,
          batchCount: 0,
          totalQuantity: 0,
          criticalCount: 0,
        };
      }
      drugMap[batch.drugId].batchCount += 1;
      drugMap[batch.drugId].totalQuantity += batch.quantityRemaining;
      if (batch.expiryDate < new Date(Date.now() + 10 * 24 * 60 * 60 * 1000)) {
        drugMap[batch.drugId].criticalCount += 1;
      }
    }

    return Object.values(drugMap);
  }

  /**
   * Get reorder recommendations
   */
  private async getReorderRecommendations() {
    const drugs = await prisma.drug.findMany({
      include: {
        batches: true,
      },
    });

    const recommendations = [];

    for (const drug of drugs) {
      const currentStock = drug.batches.reduce(
        (sum, batch) => sum + batch.quantityRemaining,
        0
      );

      if (currentStock < drug.minReorderLevel) {
        const reorderQuantity = Math.ceil(drug.maxStockLevel * 1.5);
        // Assume $5 per unit as average cost
        const estimatedCost = reorderQuantity * 5;

        recommendations.push({
          drugName: drug.name,
          currentStock,
          recommendedQuantity: reorderQuantity,
          estimatedCost,
        });
      }
    }

    return recommendations.slice(0, 10);
  }

  /**
   * Find day with highest revenue
   */
  private getBestDayOfWeek(dailyData: any[]): string {
    if (dailyData.length === 0) return 'N/A';

    const best = dailyData.reduce((max, current) =>
      current.revenue > max.revenue ? current : max
    );

    const date = new Date(best.date);
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    return days[date.getDay()];
  }
}

// Export singleton instance
export default new AnalyticsEmailJob();
