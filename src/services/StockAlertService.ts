/**
 * Stock Alert Service
 * Monitors inventory levels and sends low stock alerts to admins
 */

import prisma from '../prismaClient';
import EmailService from './EmailService';
import { lowStockAlertTemplate, LowStockAlertData } from '../templates/lowStockAlert';

class StockAlertService {
  /**
   * Check if any drugs have fallen below their reorder points
   * Sends email alert to all admins if thresholds are breached
   */
  async checkAndAlertLowStock(drugId?: string): Promise<void> {
    try {
      // Find drugs below reorder point
      const query = {
        where: drugId ? { id: drugId } : undefined,
        include: {
          batches: {
            where: {
              quantityRemaining: {
                gt: 0,
              },
            },
          },
        },
      };

      const drugs = await prisma.drug.findMany(query as any);

      const lowStockAlerts: LowStockAlertData[] = [];

      for (const drug of drugs) {
        const batches = (drug as any).batches as Array<{ quantityRemaining: number; supplierId?: string }>;

        // Calculate total quantity remaining
        const totalQuantity = batches.reduce(
          (sum, batch) => sum + batch.quantityRemaining,
          0
        );

        // Check if below reorder point
        if (totalQuantity < drug.minReorderLevel) {
          // Get supplier info
          let supplierName: string | undefined;
          let leadTimeDays: number = 7;

          if (batches.length > 0) {
            const batch = batches[0];
            if (batch.supplierId) {
              const supplier = await prisma.supplier.findUnique({
                where: { id: batch.supplierId },
              });
              if (supplier) {
                supplierName = supplier.name;
                leadTimeDays = supplier.leadTimeDays;
              }
            }
          }

          // Get sales velocity to estimate runout days
          const estimatedRunoutDays = this.estimateRunoutDays(totalQuantity);

          // Calculate reorder quantity (1.5x max stock level)
          const reorderQuantity = Math.ceil(drug.maxStockLevel * 1.5);

          // Calculate estimated loss if stockout occurs
          const estimatedRevenue = await this.estimateMonthlyRevenue(drug.id);

          lowStockAlerts.push({
            drugName: drug.name,
            currentStock: totalQuantity,
            reorderPoint: drug.minReorderLevel,
            reorderQuantity,
            supplierName,
            leadTimeDays,
            estimatedRunoutDays,
            estimatedRevenue,
          });
        }
      }

      // If there are low stock items, send alert to admins
      if (lowStockAlerts.length > 0) {
        await this.sendLowStockAlert(lowStockAlerts);
      }
    } catch (error) {
      console.error('[StockAlertService] Error checking low stock:', error);
      // Don't throw - this is a background process
    }
  }

  /**
   * Send low stock alert email to all admins
   */
  private async sendLowStockAlert(alerts: LowStockAlertData[]): Promise<void> {
    const html = lowStockAlertTemplate(alerts);

    await EmailService.sendToAdmins(
      `⚠️ Low Stock Alert - ${alerts.length} item(s) need reordering`,
      html,
      'lowStockAlert'
    );
  }

  /**
   * Estimate how many days until stock runs out based on average sales velocity
   * Returns reasonable default if no sales history
   */
  private estimateRunoutDays(currentStock: number): number {
    // For now, use a simple heuristic: assume 2 units per day average sales
    // This should be replaced with actual sales velocity calculation
    const avgDailySales = 2;
    return Math.ceil(currentStock / avgDailySales);
  }

  /**
   * Estimate monthly revenue for a drug based on sales history
   */
  private async estimateMonthlyRevenue(drugId: string): Promise<string> {
    try {
      // Get sales from last 30 days
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      const sales = await prisma.saleItem.findMany({
        where: {
          drugId,
          sale: {
            soldAt: {
              gte: thirtyDaysAgo,
            },
          },
        },
        select: {
          totalPrice: true,
        },
      });

      const totalRevenue = sales.reduce((sum, item) => sum + item.totalPrice, 0);
      const avgDailyRevenue = totalRevenue / 30;
      const estimatedMonthly = avgDailyRevenue * 30;

      return `$${Math.round(estimatedMonthly)}`;
    } catch (error) {
      return '$0';
    }
  }
}

export default new StockAlertService();
