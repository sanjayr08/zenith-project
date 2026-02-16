"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.addBatch = exports.getStatus = void 0;
const prismaClient_1 = __importDefault(require("../prismaClient"));
const catchAsync_1 = require("../utils/catchAsync");
exports.getStatus = (0, catchAsync_1.catchAsync)(async (req, res) => {
    const inventory = await prismaClient_1.default.drugMaster.findMany({
        include: {
            batches: {
                where: { quantity: { gt: 0 } },
                orderBy: { expiryDate: 'asc' }
            }
        }
    });
    res.status(200).json({
        status: 'success',
        data: inventory
    });
});
exports.addBatch = (0, catchAsync_1.catchAsync)(async (req, res) => {
    const { drugId, supplierId, batchNumber, expiryDate, quantity, purchasePrice, sellingPrice } = req.body;
    const batch = await prismaClient_1.default.$transaction(async (tx) => {
        const newBatch = await tx.inventoryBatch.create({
            data: {
                drugId,
                supplierId,
                batchNumber,
                expiryDate: new Date(expiryDate),
                quantity: Number(quantity),
                initialQty: Number(quantity),
                purchasePrice: Number(purchasePrice),
                sellingPrice: Number(sellingPrice)
            }
        });
        await tx.inventoryMovement.create({
            data: {
                batchId: newBatch.id,
                type: 'IN',
                quantity: Number(quantity),
                reason: 'Purchase'
            }
        });
        return newBatch;
    });
    res.status(201).json({
        status: 'success',
        data: batch
    });
});
