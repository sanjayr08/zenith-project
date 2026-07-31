import { GoogleGenerativeAI } from '@google/generative-ai';
import * as fs from 'fs';
import * as path from 'path';
import csvParser from 'csv-parser';
import * as XLSX from 'xlsx';
import prisma from '../prismaClient';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

interface ParsedData {
    rows: any[];
    columns: string[];
    rowCount: number;
    periodStart?: Date;
    periodEnd?: Date;
}

export class DatasetAnalysisService {
    /**
     * Parse uploaded file based on type
     */
    static async parseFile(filePath: string, fileType: string): Promise<ParsedData> {
        switch (fileType) {
            case 'csv':
                return this.parseCSV(filePath);
            case 'xlsx':
            case 'xls':
                return this.parseExcel(filePath);
            case 'json':
                return this.parseJSON(filePath);
            default:
                throw new Error(`Unsupported file type: ${fileType}`);
        }
    }

    /**
     * Parse CSV file
     */
    private static async parseCSV(filePath: string): Promise<ParsedData> {
        return new Promise((resolve, reject) => {
            const rows: any[] = [];
            let columns: string[] = [];

            fs.createReadStream(filePath)
                .pipe(csvParser())
                .on('headers', (headers) => {
                    columns = headers;
                })
                .on('data', (row) => {
                    rows.push(row);
                })
                .on('end', () => {
                    const { periodStart, periodEnd } = this.extractDateRange(rows);
                    resolve({
                        rows,
                        columns,
                        rowCount: rows.length,
                        periodStart,
                        periodEnd
                    });
                })
                .on('error', reject);
        });
    }

    /**
     * Parse Excel file
     */
    private static async parseExcel(filePath: string): Promise<ParsedData> {
        const workbook = XLSX.readFile(filePath);
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const rows = XLSX.utils.sheet_to_json(worksheet);
        const columns = rows.length > 0 ? Object.keys(rows[0] as object) : [];

        const { periodStart, periodEnd } = this.extractDateRange(rows);

        return {
            rows,
            columns,
            rowCount: rows.length,
            periodStart,
            periodEnd
        };
    }

    /**
     * Parse JSON file
     */
    private static async parseJSON(filePath: string): Promise<ParsedData> {
        const fileContent = fs.readFileSync(filePath, 'utf-8');
        const data = JSON.parse(fileContent);

        // Support both array and object with data property
        const rows = Array.isArray(data) ? data : (data.data || []);
        const columns = rows.length > 0 ? Object.keys(rows[0] as object) : [];

        const { periodStart, periodEnd } = this.extractDateRange(rows);

        return {
            rows,
            columns,
            rowCount: rows.length,
            periodStart,
            periodEnd
        };
    }

    /**
     * Extract date range from dataset
     */
    private static extractDateRange(rows: any[]): { periodStart?: Date; periodEnd?: Date } {
        const dateFields = ['date', 'createdAt', 'soldAt', 'receivedAt', 'timestamp'];
        let dates: Date[] = [];

        for (const row of rows) {
            for (const field of dateFields) {
                if (row[field]) {
                    const date = new Date(row[field]);
                    if (!isNaN(date.getTime())) {
                        dates.push(date);
                    }
                }
            }
        }

        if (dates.length === 0) return {};

        dates.sort((a, b) => a.getTime() - b.getTime());
        return {
            periodStart: dates[0],
            periodEnd: dates[dates.length - 1]
        };
    }

    /**
     * Analyze dataset using Gemini AI
     */
    static async analyzeWithAI(parsedData: ParsedData, fileName: string, datasetType: string = 'INVENTORY'): Promise<{
        summary: string;
        insights: any;
        metrics: any;
    }> {
        const model = genAI.getGenerativeModel({ model: 'gemini-pro' });

        // Prepare data sample for AI (limit to first 50 rows for context)
        const sampleData = parsedData.rows.slice(0, 50);

        let promptContext = "";

        if (datasetType === 'SALES') {
            promptContext = `
                Focus specifically on SALES PERFORMANCE and PROFITABILITY.
                Look for columns like 'Cost Price', 'Selling Price', 'Profit', 'Revenue', 'Margin'.
                If 'Profit' is not explicitly present, try to calculate it (Selling Price - Cost Price).

                Please provide:
                1. Executive summary of sales performance.
                2. Key Profitability Insights (e.g., High margin items, Low margin items, Loss leaders).
                3. Sales Trends over time.
                4. Metrics: Total Revenue, Total Estimated Profit (if calculable), Average Margin, Top Selling Item.
             `;
        } else {
            promptContext = `
                Focus on INVENTORY HEALTH and STOCK LEVELS.
                Look for expiry dates, low stock items, and restocking needs.
            `;
        }

        const prompt = `You are a data analyst for a pharmaceutical inventory management system. Analyze the following dataset and provide insights.
        
        DATASET TYPE: ${datasetType}
        ${promptContext}

Dataset: ${fileName}
Columns: ${parsedData.columns.join(', ')}
Total Rows: ${parsedData.rowCount}
${parsedData.periodStart ? `Period: ${parsedData.periodStart.toLocaleDateString()} to ${parsedData.periodEnd?.toLocaleDateString()}` : ''}

Sample Data (first 50 rows):
${JSON.stringify(sampleData, null, 2)}

Please provide:
1. A concise executive summary (2-3 sentences)
2. Key insights and trends (as a JSON array of objects with 'title' and 'description' and 'type' enum [trend, anomaly, pattern, profit, risk])
3. Important metrics (as a JSON object with metric names and values)
4. Anomalies or concerns (if any)
5. Actionable recommendations

Format your response as JSON with the following structure:
{
  "summary": "Executive summary here",
  "insights": [
    {"title": "Insight title", "description": "Insight description", "type": "trend|anomaly|pattern|profit|risk"}
  ],
  "metrics": {
    "metricName": "value" 
  },
  "recommendations": ["recommendation 1", "recommendation 2"]
}`;

        try {
            const result = await model.generateContent(prompt);
            const response = await result.response;
            const text = response.text();

            // Calculate formatted financials first
            const financialMetrics = this.calculateFinancials(parsedData.rows, parsedData.columns);
            const financialInsights = financialMetrics ? [
                {
                    title: 'Financial Overview',
                    description: `Total Revenue: ₹${financialMetrics.totalRevenue.toFixed(2)}, Estimated Cost: ₹${financialMetrics.totalCost.toFixed(2)}, Gross Profit: ₹${financialMetrics.grossProfit.toFixed(2)}`,
                    type: 'profit'
                }
            ] : [];

            // Extract JSON from AI response
            const jsonMatch = text.match(/```json\n([\s\S]*?)\n```/) || text.match(/\{[\s\S]*\}/);

            if (jsonMatch) {
                const jsonText = jsonMatch[1] || jsonMatch[0];
                const analysis = JSON.parse(jsonText);

                return {
                    summary: analysis.summary || 'Analysis completed.',
                    insights: [...(analysis.insights || []), ...financialInsights],
                    metrics: { ...analysis.metrics, ...financialMetrics, totalRows: parsedData.rowCount }
                };
            }

            // Fallback if no valid JSON found in AI response
            return {
                summary: text.substring(0, 500) + '...',
                insights: [
                    { title: 'Raw Analysis', description: text.substring(0, 200), type: 'general' },
                    ...financialInsights
                ],
                metrics: { totalRows: parsedData.rowCount, ...financialMetrics }
            };

        } catch (error) {
            console.error('AI Analysis Error:', error);

            // Fallback calculation on error
            const financialMetrics = this.calculateFinancials(parsedData.rows, parsedData.columns);

            return {
                summary: `AI Analysis unavailable. Processed ${parsedData.rowCount} records locally.`,
                insights: [
                    {
                        title: 'Analysis Error',
                        description: 'Could not generate AI insights. Showing calculated metrics only.',
                        type: 'risk'
                    },
                    ...(financialMetrics ? [{
                        title: 'Financial Overview',
                        description: `Total Revenue: ₹${financialMetrics.totalRevenue.toFixed(2)}`,
                        type: 'profit'
                    }] : [])
                ],
                metrics: {
                    totalRows: parsedData.rowCount,
                    ...financialMetrics
                }
            };
        }
    }

    /**
     * Calculate deterministic financial metrics from dataset
     */
    private static calculateFinancials(rows: any[], columns: string[]): any {
        const map = this.mapColumns(columns);

        let totalRevenue = 0;
        let totalCost = 0;

        // We need Quantity
        if (!map.quantity) return null;

        for (const row of rows) {
            const qty = parseFloat(row[map.quantity]);
            if (isNaN(qty)) continue;

            // Revenue Calculation
            let sellingPrice = 0;
            if (map.sellingPrice) {
                sellingPrice = parseFloat(row[map.sellingPrice]);
            }

            // Cost Calculation
            let costPrice = 0;
            if (map.costPrice) {
                costPrice = parseFloat(row[map.costPrice]);
            } else if (sellingPrice > 0) {
                // If no cost column, assume 30% margin for cost estimation
                costPrice = sellingPrice * 0.7;
            }

            if (!isNaN(sellingPrice)) {
                totalRevenue += (qty * sellingPrice);
            }

            if (!isNaN(costPrice)) {
                totalCost += (qty * costPrice);
            }
        }

        const grossProfit = totalRevenue - totalCost;
        const margin = totalRevenue > 0 ? (grossProfit / totalRevenue) * 100 : 0;

        return {
            totalRevenue,
            totalCost,
            grossProfit,
            margin
        };
    }
    /**
     * Import parsed dataset into Inventory
     */
    static async importToInventory(analysisId: string) {
        // 1. Get the analysis record to find the file
        const analysis = await prisma.datasetAnalysis.findUnique({
            where: { id: analysisId }
        });

        if (!analysis || !analysis.filePath) {
            throw new Error('Analysis record not found or missing file path');
        }

        // 2. Parse the file again using the stored path
        const parsedData = await this.parseFile(analysis.filePath, analysis.fileType);

        // 3. Heuristic Column Mapping
        const map = this.mapColumns(parsedData.columns);

        if (!map.name || !map.quantity) {
            throw new Error('Could not identify required columns (Drug Name, Quantity). Please ensure columns are named clearly.');
        }

        // 4. Process Rows in Transaction
        const results = await prisma.$transaction(async (tx: any) => {
            let importedCount = 0;
            let errors = [];

            for (const row of parsedData.rows) {
                try {
                    const drugName = row[map.name];
                    const quantity = Number(row[map.quantity]);
                    const batchNumber = map.batch ? row[map.batch] : `IMP-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
                    const expiryDate = map.expiry ? new Date(row[map.expiry]) : new Date(Date.now() + 365 * 24 * 60 * 60 * 1000); // Default 1 year
                    const unitCost = map.cost ? Number(row[map.cost]) : 0;
                    const manufacturer = map.manufacturer ? row[map.manufacturer] : 'Unknown';

                    if (!drugName || isNaN(quantity)) continue;

                    // Upsert Drug
                    let drug = await tx.drug.findFirst({
                        where: { name: { equals: drugName, mode: 'insensitive' } }
                    });

                    if (!drug) {
                        drug = await tx.drug.create({
                            data: {
                                name: drugName,
                                manufacturer: manufacturer,
                                category: 'Imported',
                                description: 'Imported via Dataset Analysis',
                                unit: 'Unit',
                                minReorderLevel: 10
                            }
                        });
                    }

                    // Create Batch
                    // Check if batch exists to avoid duplicates if re-importing
                    const existingBatch = await tx.purchaseBatch.findFirst({
                        where: { batchNumber: String(batchNumber), drugId: drug.id }
                    });

                    if (!existingBatch) {
                        const batch = await tx.purchaseBatch.create({
                            data: {
                                drugId: drug.id,
                                batchNumber: String(batchNumber),
                                quantityReceived: quantity,
                                quantityRemaining: quantity,
                                expiryDate: expiryDate,
                                unitCost: unitCost
                            }
                        });

                        // Log Movement
                        await tx.inventoryMovement.create({
                            data: {
                                batchId: batch.id,
                                type: 'IMPORT',
                                quantityChange: quantity,
                                reason: `Imported from ${analysis.fileName}`
                            }
                        });

                        importedCount++;
                    }
                } catch (e: any) {
                    errors.push(`Row error: ${e.message}`);
                }
            }

            return { importedCount, errors };
        });

        return results;
    }

    /**
     * Heuristic to map columns to DB fields
     */
    private static mapColumns(columns: string[]) {
        const lowerCols = columns.map(c => c.toLowerCase());
        const map: any = {};

        const findCol = (keywords: string[]) => {
            const index = lowerCols.findIndex(c => keywords.some(k => c.includes(k)));
            return index !== -1 ? columns[index] : null;
        };

        map.name = findCol(['drug', 'name', 'product', 'item', 'medicine']);
        map.batch = findCol(['batch', 'lot', 'id']);
        map.expiry = findCol(['exp', 'date', 'valid']);
        map.quantity = findCol(['qty', 'quantity', 'stock', 'count', 'units']);

        // More specific mapping for financials
        map.sellingPrice = findCol(['selling', 'mrp', 'price', 'rate', 'amount', 'sales']);
        map.costPrice = findCol(['cost', 'purchase', 'buy', 'incoming']);

        // Fallback
        map.cost = map.sellingPrice || map.costPrice;
        map.manufacturer = findCol(['man', 'mfg', 'supplier', 'brand', 'maker']);

        return map;
    }

    /**
     * Clean up uploaded file
     */
    static deleteFile(filePath: string): void {
        try {
            if (fs.existsSync(filePath)) {
                fs.unlinkSync(filePath);
            }
        } catch (error) {
            console.error('Error deleting file:', error);
        }
    }
}

