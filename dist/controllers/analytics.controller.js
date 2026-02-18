"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getPurchaseSummary = exports.getDashboardAnalytics = void 0;
const prismaClient_1 = __importDefault(require("../prismaClient"));
const catchAsync_1 = require("../utils/catchAsync");
exports.getDashboardAnalytics = (0, catchAsync_1.catchAsync)(async (req, res) => {
    // 1. Sales Velocity (Last 30 days)
    const salesVelocity = await prismaClient_1.default.$queryRaw `
    SELECT DATE(timestamp) as date, SUM("totalAmount") as total
    FROM sales_transactions
    WHERE timestamp > NOW() - INTERVAL '30 days'
    GROUP BY DATE(timestamp)
    ORDER BY date ASC
  `;
    // 2. Expiry Risk (Next 90 days)
    const threeMonthsFromNow = new Date();
    threeMonthsFromNow.setDate(threeMonthsFromNow.getDate() + 90);
    const expiryRisk = await prismaClient_1.default.inventoryBatch.findMany({
        where: {
            expiryDate: { lte: threeMonthsFromNow, gt: new Date() },
            quantity: { gt: 0 }
        },
        include: { drug: true },
        orderBy: { expiryDate: 'asc' }
    });
    // 3. Profit Analytics
    const profitStats = await prismaClient_1.default.$queryRaw `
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
exports.getPurchaseSummary = (0, catchAsync_1.catchAsync)(async (req, res) => {
    const { AnalyticsService } = require('../services/AnalyticsService'); // Lazy load to avoid circular deps if any
    const summary = await AnalyticsService.getPurchaseSummary();
    res.status(200).json({
        status: 'success',
        data: summary
    });
});
