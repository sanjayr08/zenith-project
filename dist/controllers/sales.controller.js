"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.processSale = void 0;
const prismaClient_1 = __importDefault(require("../prismaClient"));
const catchAsync_1 = require("../utils/catchAsync");
const AppError_1 = require("../utils/AppError");
exports.processSale = (0, catchAsync_1.catchAsync)(async (req, res) => {
    const { items } = req.body; // Array of { drugId: string, quantity: number }
    if (!items || !items.length) {
        throw new AppError_1.AppError('No items provided', 400);
    }
    const result = await prismaClient_1.default.$transaction(async (tx) => {
        let totalAmount = 0;
        const salesItemsData = [];
        for (const item of items) {
            const { drugId, quantity } = item;
            let remainingToDeduct = quantity;
            // FEFO: Get available batches ordered by expiry
            const batches = await tx.inventoryBatch.findMany({
                where: {
                    drugId,
                    quantity: { gt: 0 },
                    expiryDate: { gt: new Date() }
                },
                orderBy: { expiryDate: 'asc' }
            });
            const totalInStock = batches.reduce((sum, b) => sum + b.quantity, 0);
            if (totalInStock < quantity) {
                throw new AppError_1.AppError(`Insufficient stock for drug ID ${drugId}`, 400);
            }
            for (const batch of batches) {
                if (remainingToDeduct <= 0)
                    break;
                const deductAmount = Math.min(batch.quantity, remainingToDeduct);
                // Update batch
                await tx.inventoryBatch.update({
                    where: { id: batch.id },
                    data: { quantity: { decrement: deductAmount } }
                });
                // Log movement
                await tx.inventoryMovement.create({
                    data: {
                        batchId: batch.id,
                        type: 'OUT',
                        quantity: deductAmount,
                        reason: 'Sale'
                    }
                });
                salesItemsData.push({
                    batchId: batch.id,
                    quantity: deductAmount,
                    pricePerUnit: batch.sellingPrice,
                    totalPrice: deductAmount * batch.sellingPrice
                });
                totalAmount += deductAmount * batch.sellingPrice;
                remainingToDeduct -= deductAmount;
            }
        }
        // Create Transaction
        const transaction = await tx.salesTransaction.create({
            data: {
                totalAmount,
                items: {
                    create: salesItemsData.map(si => ({
                        batchId: si.batchId,
                        quantity: si.quantity,
                        pricePerUnit: si.pricePerUnit,
                        totalPrice: si.totalPrice
                    }))
                }
            },
            include: { items: true }
        });
        return transaction;
    });
    res.status(201).json({
        status: 'success',
        data: result
    });
});
