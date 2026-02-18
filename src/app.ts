// @ts-nocheck
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import authRoutes from './routes/auth.routes';
import inventoryRoutes from './routes/inventory.routes';
import salesRoutes from './routes/sales.routes';
import analyticsRoutes from './routes/analytics.routes';
import { AppError } from './utils/AppError';
import { Request, Response, NextFunction } from 'express';

const app = express();

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json());

import userRoutes from './routes/user.routes';
import datasetAnalysisRoutes from './routes/datasetAnalysis.routes';
import paypalRoutes from './routes/paypal.routes';
import predictionRoutes from './routes/prediction.routes';
import adminRoutes from './routes/admin.routes';

// Routes
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/users', userRoutes);
app.use('/api/v1/inventory', inventoryRoutes);
app.use('/api/v1/sales', salesRoutes);
app.use('/api/v1/analytics', analyticsRoutes);
app.use('/api/v1/dataset-analysis', datasetAnalysisRoutes);
app.use('/api/v1/paypal', paypalRoutes);
app.use('/api/v1/predictions', predictionRoutes);
app.use('/api/v1/admin', adminRoutes);

// Error Handling
app.use((err: any, req: Request, res: Response, next: NextFunction) => {
    err.statusCode = err.statusCode || 500;
    err.status = err.status || 'error';

    res.status(err.statusCode).json({
        status: err.status,
        message: err.message,
        stack: process.env.NODE_ENV === 'development' ? err.stack : undefined,
    });
});

export default app;
