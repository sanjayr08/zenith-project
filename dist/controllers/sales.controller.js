"use strict";
var _a;
Object.defineProperty(exports, "__esModule", { value: true });
exports.SalesController = void 0;
const SalesService_1 = require("../services/SalesService");
const SalesAnalyticsService_1 = require("../services/SalesAnalyticsService");
const AppError_1 = require("../utils/AppError");
const catchAsync_1 = require("../utils/catchAsync");
class SalesController {
}
exports.SalesController = SalesController;
_a = SalesController;
/**
 * Create a new sale with FEFO logic
 */
SalesController.createSale = (0, catchAsync_1.catchAsync)(async (req, res, next) => {
    const userId = req.user?.id;
    const { items } = req.body;
    if (!userId) {
        return next(new AppError_1.AppError('User not authenticated', 401));
    }
    if (!items || !Array.isArray(items) || items.length === 0) {
        return next(new AppError_1.AppError('Sale items are required', 400));
    }
    // Validate item structure
    for (const item of items) {
        if (!item.drugId || !item.quantity || !item.sellingPrice) {
            return next(new AppError_1.AppError('Each item must have drugId, quantity, and sellingPrice', 400));
        }
    }
    const sale = await SalesService_1.SalesService.processSale(userId, items);
    res.status(201).json({
        status: 'success',
        data: {
            sale
        }
    });
});
/**
 * Get real-time sales analytics
 */
SalesController.getAnalytics = (0, catchAsync_1.catchAsync)(async (req, res, next) => {
    const analytics = await SalesAnalyticsService_1.SalesAnalyticsService.getProfitAnalysis();
    res.status(200).json({
        status: 'success',
        data: analytics
    });
});
