import prisma from '../prismaClient';

export class SalesAnalyticsService {
    /**
     * Get profit analysis for a given period
     */
    static async getProfitAnalysis(startDate?: Date, endDate?: Date) {
        // Default to last 30 days if no dates provided
        const end = endDate || new Date();
        const start = startDate || new Date(new Date().setDate(end.getDate() - 30));

        // Fetch sales with items and batch details
        const sales = await prisma.sale.findMany({
            where: {
                soldAt: {
                    gte: start,
                    lte: end
                }
            },
            include: {
                items: {
                    include: {
                        batch: {
                            include: {
                                drug: true
                            }
                        }
                    }
                }
            },
            orderBy: {
                soldAt: 'asc'
            }
        });

        let totalRevenue = 0;
        let totalCost = 0;
        let totalProfit = 0;
        const salesByDate: Record<string, any> = {};
        const drugPerformance: Record<string, any> = {};

        // Process each sale
        sales.forEach(sale => {
            const dateKey = sale.soldAt.toISOString().split('T')[0];

            if (!salesByDate[dateKey]) {
                salesByDate[dateKey] = {
                    date: dateKey,
                    revenue: 0,
                    cost: 0,
                    profit: 0,
                    salesCount: 0
                };
            }

            salesByDate[dateKey].salesCount++;

            sale.items.forEach(item => {
                const revenue = item.totalPrice;
                const cost = item.quantitySold * item.batch.unitCost;
                const profit = revenue - cost;

                // Aggregate Totals
                totalRevenue += revenue;
                totalCost += cost;
                totalProfit += profit;

                // Aggregate by Date
                salesByDate[dateKey].revenue += revenue;
                salesByDate[dateKey].cost += cost;
                salesByDate[dateKey].profit += profit;

                // Aggregate by Drug
                const drugName = item.batch.drug.name;
                if (!drugPerformance[drugName]) {
                    drugPerformance[drugName] = {
                        name: drugName,
                        quantitySold: 0,
                        revenue: 0,
                        cost: 0,
                        profit: 0
                    };
                }

                drugPerformance[drugName].quantitySold += item.quantitySold;
                drugPerformance[drugName].revenue += revenue;
                drugPerformance[drugName].cost += cost;
                drugPerformance[drugName].profit += profit;
            });
        });

        // Format Date Trend Data
        const trendData = Object.values(salesByDate).map((entry: any) => ({
            ...entry,
            margin: entry.revenue > 0 ? (entry.profit / entry.revenue) * 100 : 0
        }));

        // Format Drug Performance Data
        const productPerformance = Object.values(drugPerformance)
            .map((entry: any) => ({
                ...entry,
                margin: entry.revenue > 0 ? (entry.profit / entry.revenue) * 100 : 0
            }))
            .sort((a: any, b: any) => b.profit - a.profit); // Sort by highest profit

        return {
            summary: {
                totalRevenue,
                totalCost,
                totalProfit,
                grossMargin: totalRevenue > 0 ? (totalProfit / totalRevenue) * 100 : 0,
                totalSales: sales.length,
                periodStart: start,
                periodEnd: end
            },
            trend: trendData,
            products: productPerformance
        };
    }
}
