import prisma from '../prismaClient';
import { AppError } from '../utils/AppError';
import StockAlertService from './StockAlertService';

interface SaleRequestItem {
    drugId: string;
    quantity: number;
    sellingPrice: number;
}

export class SalesService {
    /**
     * Process a sale with strict FEFO (First-Expiry-First-Out) logic.
     * All inventory updates and sale records are handled within a single atomic transaction.
     */
    static async processSale(userId: string, items: SaleRequestItem[]) {
        // Process sale within transaction
        const sale = await prisma.$transaction(async (tx: any) => {
            let totalAmount = 0;
            const saleItemsData = [];

            // 1. Iterate through each requested item
            for (const item of items) {
                const { drugId, quantity, sellingPrice } = item;

                if (quantity <= 0) {
                    throw new AppError(`Invalid quantity for item: ${quantity} `, 400);
                }

                // 2. Fetch valid batches for this drug, ordered by expiryDate ASC (FEFO)
                // strict: quantityRemaining > 0 AND expiryDate >= NOW
                const validBatches = await tx.purchaseBatch.findMany({
                    where: {
                        drugId: drugId,
                        quantityRemaining: { gt: 0 },
                        expiryDate: { gte: new Date() } // Reject expired stock
                    },
                    orderBy: { expiryDate: 'asc' }
                });

                // 3. Calculate total available stock
                const totalAvailable = validBatches.reduce((sum, batch) => sum + batch.quantityRemaining, 0);

                if (totalAvailable < quantity) {
                    const drugName = (await tx.drug.findUnique({ where: { id: drugId } }))?.name || drugId;
                    throw new AppError(`Insufficient stock for ${drugName}.Requested: ${quantity}, Available: ${totalAvailable} `, 400);
                }

                // 4. Deduct stock batch-by-batch (FEFO)
                let remainingToDeduct = quantity;

                for (const batch of validBatches) {
                    if (remainingToDeduct <= 0) break;

                    const deduction = Math.min(batch.quantityRemaining, remainingToDeduct);

                    // Update batch stock
                    await tx.purchaseBatch.update({
                        where: { id: batch.id },
                        data: { quantityRemaining: { decrement: deduction } }
                    });

                    // Create Inventory Movement Record
                    await tx.inventoryMovement.create({
                        data: {
                            batchId: batch.id,
                            type: 'SALE',
                            quantityChange: -deduction,
                            reason: 'Sale processing (FEFO)'
                        }
                    });

                    // Prepare SaleItem data (linked to specific batch)
                    saleItemsData.push({
                        batchId: batch.id,
                        drugId: drugId,
                        quantitySold: deduction,
                        sellingPrice: sellingPrice,
                        totalPrice: deduction * sellingPrice
                    });

                    remainingToDeduct -= deduction;
                }

                totalAmount += quantity * sellingPrice;
            }

            // 5. Create the Sale record with all items
            const sale = await tx.sale.create({
                data: {
                    soldBy: userId,
                    totalAmount: totalAmount,
                    items: {
                        create: saleItemsData.map(item => ({
                            batchId: item.batchId,
                            drugId: item.drugId,
                            quantitySold: item.quantitySold,
                            sellingPrice: item.sellingPrice,
                            totalPrice: item.totalPrice
                        }))
                    }
                },
                include: {
                    items: {
                        include: {
                            drug: true,
                            batch: true
                        }
                    }
                }
            });

            return sale;
        });

        // Check for low stock alerts after sale is committed (non-blocking)
        try {
            const soldDrugIds = items.map(item => item.drugId);
            for (const drugId of soldDrugIds) {
                await StockAlertService.checkAndAlertLowStock(drugId);
            }
        } catch (error) {
            console.error('[SalesService] Error checking stock alerts:', error);
            // Don't fail the sale if alert check fails
        }

        return sale;
    }

    /**
     * Get recent sales history with items and drug details.
     */
    static async getRecentHistory(limit: number = 50) {
        return await prisma.sale.findMany({
            take: limit,
            orderBy: {
                createdAt: 'desc'
            },
            include: {
                items: {
                    include: {
                        drug: true,
                        batch: true
                    }
                },
                user: {
                    select: {
                        id: true,
                        name: true,
                        email: true
                    }
                }
            }
        });
    }
}
