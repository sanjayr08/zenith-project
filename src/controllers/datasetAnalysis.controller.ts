import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { DatasetAnalysisService } from '../services/DatasetAnalysisService';
import * as path from 'path';

const prisma = new PrismaClient();

export class DatasetAnalysisController {
    /**
     * Upload and analyze dataset
     */
    static async uploadDataset(req: Request, res: Response) {
        try {
            console.log('📤 Upload request received');

            if (!req.file) {
                console.log('❌ No file in request');
                return res.status(400).json({
                    success: false,
                    message: 'No file uploaded'
                });
            }

            const file = req.file;
            const userId = (req as any).user?.id || 'unknown';
            const fileType = path.extname(file.originalname).substring(1).toLowerCase();

            console.log(`📁 File received: ${file.originalname}, Type: ${fileType}, Size: ${file.size} bytes`);

            // Validate file type
            if (!['csv', 'xlsx', 'xls', 'json'].includes(fileType)) {
                console.log(`❌ Invalid file type: ${fileType}`);
                DatasetAnalysisService.deleteFile(file.path);
                return res.status(400).json({
                    success: false,
                    message: 'Invalid file type. Only CSV, Excel, and JSON files are supported.'
                });
            }

            console.log('🔍 Parsing file...');
            // Parse file
            const parsedData = await DatasetAnalysisService.parseFile(file.path, fileType);
            console.log(`✅ File parsed: ${parsedData.rowCount} rows, ${parsedData.columns.length} columns`);

            const datasetType = req.body.datasetType || 'INVENTORY';

            console.log('🤖 Starting AI analysis...');
            // Analyze with AI
            const analysis = await DatasetAnalysisService.analyzeWithAI(parsedData, file.originalname, datasetType);
            console.log('✅ AI analysis complete');

            console.log('💾 Saving to database...');
            // Save to database
            const datasetAnalysis = await prisma.datasetAnalysis.create({
                data: {
                    fileName: file.originalname,
                    fileType,
                    uploadedBy: userId,
                    summary: analysis.summary,
                    insights: analysis.insights,
                    metrics: analysis.metrics,
                    rowCount: parsedData.rowCount,
                    periodStart: parsedData.periodStart,
                    periodEnd: parsedData.periodEnd,
                    filePath: file.path,
                    datasetType
                }
            });
            console.log(`✅ Saved to database with ID: ${datasetAnalysis.id}`);

            // Clean up uploaded file
            DatasetAnalysisService.deleteFile(file.path);
            console.log('🗑️ Temporary file deleted');

            res.status(201).json({
                success: true,
                message: 'Dataset uploaded and analyzed successfully',
                data: datasetAnalysis
            });
        } catch (error: any) {
            console.error('❌ Upload error:', error);
            console.error('Error stack:', error.stack);

            // Clean up file on error
            if (req.file) {
                DatasetAnalysisService.deleteFile(req.file.path);
            }

            res.status(500).json({
                success: false,
                message: 'Failed to process dataset',
                error: error.message
            });
        }
    }

    /**
     * Get all dataset analyses (Admin only)
     */
    static async getAllAnalyses(req: Request, res: Response) {
        try {
            const analyses = await prisma.datasetAnalysis.findMany({
                orderBy: { uploadedAt: 'desc' }
            });

            res.json({
                success: true,
                data: analyses
            });
        } catch (error: any) {
            console.error('Get analyses error:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to fetch analyses',
                error: error.message
            });
        }
    }

    /**
     * Get specific analysis by ID
     */
    static async getAnalysisById(req: Request, res: Response) {
        try {
            const { id } = req.params;

            const analysis = await prisma.datasetAnalysis.findUnique({
                where: { id }
            });

            if (!analysis) {
                return res.status(404).json({
                    success: false,
                    message: 'Analysis not found'
                });
            }

            res.json({
                success: true,
                data: analysis
            });
        } catch (error: any) {
            console.error('Get analysis error:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to fetch analysis',
                error: error.message
            });
        }
    }

    /**
     * Delete analysis
     */
    static async deleteAnalysis(req: Request, res: Response) {
        try {
            const { id } = req.params;

            await prisma.datasetAnalysis.delete({
                where: { id }
            });

            res.json({
                success: true,
                message: 'Analysis deleted successfully'
            });
        } catch (error: any) {
            console.error('Delete analysis error:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to delete analysis',
                error: error.message
            });
        }
    }

    /**
     * Import dataset to inventory
     */
    static async importDataset(req: Request, res: Response) {
        try {
            const { id } = req.params;
            const result = await DatasetAnalysisService.importToInventory(id);

            res.status(200).json({
                status: 'success',
                message: `Successfully imported ${result.importedCount} items.`,
                data: result
            });
        } catch (error: any) {
            console.error('Import error:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to import dataset',
                error: error.message
            });
        }
    }
}
