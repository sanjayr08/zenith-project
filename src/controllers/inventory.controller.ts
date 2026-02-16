// @ts-nocheck
import { Request, Response } from 'express';
import { InventoryService } from '../services/InventoryService';
import { catchAsync } from '../utils/catchAsync';
import { AppError } from '../utils/AppError';

export const getStatus = catchAsync(async (req: Request, res: Response) => {
    const status = await InventoryService.getStatus();

    res.status(200).json({
        status: 'success',
        data: status
    });
});

export const getExpiryRisk = catchAsync(async (req: Request, res: Response) => {
    const risk = await InventoryService.getExpiryRisk();

    res.status(200).json({
        status: 'success',
        data: risk
    });
});

export const addBatch = catchAsync(async (req: Request, res: Response) => {
    const batch = await InventoryService.addBatch(req.body);

    res.status(201).json({
        status: 'success',
        data: batch
    });
});

export const getMetadata = catchAsync(async (req: Request, res: Response) => {
    const metadata = await InventoryService.getMetadata();

    res.status(200).json({
        status: 'success',
        data: metadata
    });
});
