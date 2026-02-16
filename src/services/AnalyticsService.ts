// @ts-nocheck
import prisma from '../prismaClient';

export class AnalyticsService {
    static async getPurchaseSummary() {
        // Fetch real data from Prisma
        const purchases = await (prisma as any).purchaseBatch.findMany({
            include: {
                drug: true,
                supplier: true
            }
        });

        // A. Inventory Overview
        const uniqueDrugs = new Set(purchases.map((p: any) => p.drug?.name?.toLowerCase().trim())).size;
        const totalQuantity = purchases.reduce((sum: number, p: any) => sum + p.quantityReceived, 0);

        // Calculate Total Purchase Value: quantityReceived * unitCost
        const totalPurchaseValue = purchases.reduce((sum: number, p: any) => sum + (p.quantityReceived * p.unitCost), 0);

        // B. Drug-wise Summary
        const drugSummaryMap = new Map();

        for (const p of purchases) {
            const normalizedName = p.drug?.name?.trim() || 'Unknown Drug';

            if (!drugSummaryMap.has(normalizedName)) {
                drugSummaryMap.set(normalizedName, {
                    drugName: normalizedName,
                    totalQty: 0,
                    totalValue: 0,
                    batchCount: 0,
                    earliestExpiry: p.expiryDate // Keep as Date object
                });
            }

            const entry = drugSummaryMap.get(normalizedName);
            const purchaseCost = p.quantityReceived * p.unitCost;

            entry.totalQty += p.quantityReceived;
            entry.totalValue += purchaseCost;
            entry.batchCount += 1;

            // Track earliest expiry
            if (new Date(p.expiryDate) < new Date(entry.earliestExpiry)) {
                entry.earliestExpiry = p.expiryDate;
            }
        }

        const drugSummary = Array.from(drugSummaryMap.values()).map((d: any) => ({
            ...d,
            avgUnitCost: d.totalQty > 0 ? d.totalValue / d.totalQty : 0,
            earliestExpiry: new Date(d.earliestExpiry).toISOString().split('T')[0] // Format for frontend
        }));

        // C. Supplier-wise Summary
        const supplierMap = new Map();

        for (const p of purchases) {
            // Some batches might be initial stock without a supplier
            const supplierName = p.supplier?.name?.trim() || 'Direct/Unknown';

            if (!supplierMap.has(supplierName)) {
                supplierMap.set(supplierName, {
                    supplierName: supplierName,
                    totalQty: 0,
                    totalValue: 0,
                    purchaseCount: 0
                });
            }

            const entry = supplierMap.get(supplierName);
            const purchaseCost = p.quantityReceived * p.unitCost;

            entry.totalQty += p.quantityReceived;
            entry.totalValue += purchaseCost;
            entry.purchaseCount += 1;
        }

        const supplierSummary = Array.from(supplierMap.values());

        // D. Expiry Risk Analysis
        const expiryAnalysis = {
            expired: 0,
            lessThan90Days: 0,
            between90And180Days: 0,
            moreThan180Days: 0,
            batches: [] as any[]
        };

        const today = new Date();
        const day90 = new Date(); day90.setDate(today.getDate() + 90);
        const day180 = new Date(); day180.setDate(today.getDate() + 180);

        for (const p of purchases) {
            const exp = new Date(p.expiryDate);
            let status = 'OK';

            if (exp < today) {
                expiryAnalysis.expired++;
                status = 'EXPIRED';
            } else if (exp < day90) {
                expiryAnalysis.lessThan90Days++;
                status = 'CRITICAL';
            } else if (exp < day180) {
                expiryAnalysis.between90And180Days++;
                status = 'WARNING';
            } else {
                expiryAnalysis.moreThan180Days++;
                status = 'GOOD';
            }

            // Add to watchlist if risk exists
            if (status !== 'GOOD') {
                expiryAnalysis.batches.push({
                    batchNumber: p.batchNumber,
                    drugName: p.drug?.name || 'Unknown',
                    expiryDate: exp.toISOString().split('T')[0],
                    status
                });
            }
        }

        // Sort risky batches by expiry date (ascending)
        expiryAnalysis.batches.sort((a, b) => new Date(a.expiryDate).getTime() - new Date(b.expiryDate).getTime());

        return {
            overview: {
                uniqueDrugs,
                totalQuantity,
                totalPurchaseValue
            },
            drugSummary,
            supplierSummary,
            expiryAnalysis
        };
    }
}
