import { Request, Response } from 'express';
import prisma from '../prismaClient';
import { catchAsync } from '../utils/catchAsync';

export const getDashboardAnalytics = catchAsync(async (req: Request, res: Response) => {
  // 1. Sales Velocity (Last 30 days)
  const salesVelocity = await prisma.$queryRaw`
    SELECT DATE(timestamp) as date, SUM("totalAmount") as total
    FROM sales_transactions
    WHERE timestamp > NOW() - INTERVAL '30 days'
    GROUP BY DATE(timestamp)
    ORDER BY date ASC
  `;

  // 2. Expiry Risk (Next 90 days)
  const threeMonthsFromNow = new Date();
  threeMonthsFromNow.setDate(threeMonthsFromNow.getDate() + 90);

  const expiryRisk = await prisma.inventoryBatch.findMany({
    where: {
      expiryDate: { lte: threeMonthsFromNow, gt: new Date() },
      quantity: { gt: 0 }
    },
    include: { drug: true },
    orderBy: { expiryDate: 'asc' }
  });

  // 3. Profit Analytics
  const profitStats = await prisma.$queryRaw`
    SELECT 
      dm.name as drugName,
      SUM(si.quantity * (ib."sellingPrice" - ib."purchasePrice")) as totalProfit
    FROM sales_items si
    JOIN inventory_batches ib ON si."batchId" = ib.id
    JOIN drug_masters dm ON ib."drugId" = dm.id
    GROUP BY dm.name
    ORDER BY totalProfit DESC
    LIMIT 10
  `;

  res.status(200).json({
    status: 'success',
    data: {
      salesVelocity,
      expiryRisk,
      profitStats
    }
  });
});

export const getPurchaseSummary = catchAsync(async (req: Request, res: Response) => {
  const { AnalyticsService } = require('../services/AnalyticsService'); // Lazy load to avoid circular deps if any
  const summary = await AnalyticsService.getPurchaseSummary();

  res.status(200).json({
    status: 'success',
    data: summary
  });
});
