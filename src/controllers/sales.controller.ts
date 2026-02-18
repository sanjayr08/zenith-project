
import { Request, Response, NextFunction } from 'express';
import { SalesService } from '../services/SalesService';
import { SalesAnalyticsService } from '../services/SalesAnalyticsService';
import { AppError } from '../utils/AppError';
import { catchAsync } from '../utils/catchAsync';

export class SalesController {
    /**
     * Create a new sale with FEFO logic
     */
    static createSale = catchAsync(async (req: Request, res: Response, next: NextFunction) => {
        const userId = (req as any).user?.id;
        const { items } = req.body;

        if (!userId) {
            return next(new AppError('User not authenticated', 401));
        }

        if (!items || !Array.isArray(items) || items.length === 0) {
            return next(new AppError('Sale items are required', 400));
        }

        // Validate item structure
        for (const item of items) {
            if (!item.drugId || !item.quantity || !item.sellingPrice) {
                return next(new AppError('Each item must have drugId, quantity, and sellingPrice', 400));
            }
        }

        const sale = await SalesService.processSale(userId, items);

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
    static getAnalytics = catchAsync(async (req: Request, res: Response, next: NextFunction) => {
        const analytics = await SalesAnalyticsService.getProfitAnalysis();

        res.status(200).json({
            status: 'success',
            data: analytics
        });
    });

    /**
     * Get recent sales history
     */
    static getHistory = catchAsync(async (req: Request, res: Response) => {
        const history = await SalesService.getRecentHistory();
        res.status(200).json({
            status: 'success',
            data: history
        });
    });
}

