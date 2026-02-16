// @ts-nocheck
import prisma from '../prismaClient';
import { AppError } from '../utils/AppError';

export class InventoryService {
    static async addBatch(data: {
        drugId: string;
        batchNumber: string;
        supplierId?: string;
        expiryDate: Date;
        quantity: number;
        unitCost: number;
    }) {
        return prisma.$transaction(async (tx: any) => {
            // 1. Create Purchase Batch
            const batch = await tx.purchaseBatch.create({
                data: {
                    drugId: data.drugId,
                    supplierId: data.supplierId,
                    batchNumber: data.batchNumber,
                    expiryDate: new Date(data.expiryDate),
                    quantityReceived: data.quantity,
                    quantityRemaining: data.quantity, // Initially same as received
                    unitCost: data.unitCost,
                }
            });

            // 2. Log Movement
            await tx.inventoryMovement.create({
                data: {
                    batchId: batch.id,
                    type: 'PURCHASE',
                    quantityChange: data.quantity,
                    reason: 'Initial Purchase'
                }
            });

            return batch;
        });

        // Emit event outside transaction
        try {
            const { getIO } = require('../socket');
            const io = getIO();
            io.emit('inventory:updated', batch);
        } catch (e) { console.error('Socket emit failed', e); }

        return batch;
    }

    static async checkStock(drugId: string) {
        const result = await (prisma as any).purchaseBatch.aggregate({
            where: {
                drugId,
                quantityRemaining: { gt: 0 }
            },
            _sum: {
                quantityRemaining: true
            }
        });
        return result._sum.quantityRemaining || 0;
    }

    static async getExpiryRisk(daysThreshold = 30) {
        const thresholdDate = new Date();
        thresholdDate.setDate(thresholdDate.getDate() + daysThreshold);

        return (prisma as any).purchaseBatch.findMany({
            where: {
                quantityRemaining: { gt: 0 },
                expiryDate: { lte: thresholdDate }
            },
            include: {
                drug: true
            },
            orderBy: {
                expiryDate: 'asc'
            }
        });
    }

    static async getStatus() {
        // Fetch all active batches with drug details
        const batches = await (prisma as any).purchaseBatch.findMany({
            where: {
                quantityRemaining: { gt: 0 }
            },
            include: {
                drug: true
            },
            orderBy: {
                expiryDate: 'asc'
            }
        });

        // Group by Drug
        const inventoryMap = new Map();

        batches.forEach((batch: any) => {
            if (!inventoryMap.has(batch.drugId)) {
                inventoryMap.set(batch.drugId, {
                    _id: batch.drugId, // Frontend uses _id as key sometimes
                    drugId: batch.drugId,
                    drugName: batch.drug?.name,
                    drugDetails: batch.drug, // Include full details
                    totalStock: 0,
                    value: 0,
                    batches: []
                });
            }

            const item = inventoryMap.get(batch.drugId);
            item.totalStock += batch.quantityRemaining;
            item.value += batch.quantityRemaining * batch.unitCost;
            item.batches.push(batch);
        });

        return Array.from(inventoryMap.values());
    }
    static async getMetadata() {
        const drugs = await (prisma as any).drug.findMany();
        const suppliers = await (prisma as any).supplier.findMany();
        return { drugs, suppliers };
    }
}
