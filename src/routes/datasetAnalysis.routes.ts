import { Router } from 'express';
import multer from 'multer';
import * as path from 'path';
import * as fs from 'fs';
import { DatasetAnalysisController } from '../controllers/datasetAnalysis.controller';
import { protect } from '../middleware/jwt.middleware';
import { adminOnly } from '../middleware/rbac.middleware';

const router = Router();

// Create uploads directory if it doesn't exist
const uploadsDir = path.join(process.cwd(), 'uploads');
if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
}

// Configure multer for file uploads
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadsDir);
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
    }
});

const upload = multer({
    storage,
    limits: {
        fileSize: 10 * 1024 * 1024 // 10MB limit
    },
    fileFilter: (req, file, cb) => {
        const allowedTypes = ['.csv', '.xlsx', '.xls', '.json'];
        const ext = path.extname(file.originalname).toLowerCase();

        if (allowedTypes.includes(ext)) {
            cb(null, true);
        } else {
            cb(new Error('Invalid file type. Only CSV, Excel, and JSON files are allowed.'));
        }
    }
});

// Routes
router.post(
    '/upload',
    protect,
    upload.single('dataset'),
    DatasetAnalysisController.uploadDataset
);

router.get(
    '/analyses',
    protect,
    adminOnly(),
    DatasetAnalysisController.getAllAnalyses
);

router.get(
    '/analyses/:id',
    protect,
    adminOnly(),
    DatasetAnalysisController.getAnalysisById
);

router.delete(
    '/analyses/:id',
    protect,
    adminOnly(),
    DatasetAnalysisController.deleteAnalysis
);

router.post('/:id/import', DatasetAnalysisController.importDataset);

export default router;
