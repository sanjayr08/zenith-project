"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// @ts-nocheck
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const helmet_1 = __importDefault(require("helmet"));
const auth_routes_1 = __importDefault(require("./routes/auth.routes"));
const inventory_routes_1 = __importDefault(require("./routes/inventory.routes"));
const sales_routes_1 = __importDefault(require("./routes/sales.routes"));
const analytics_routes_1 = __importDefault(require("./routes/analytics.routes"));
const app = (0, express_1.default)();
// Middleware
app.use((0, helmet_1.default)());
app.use((0, cors_1.default)());
app.use(express_1.default.json());
const user_routes_1 = __importDefault(require("./routes/user.routes"));
const datasetAnalysis_routes_1 = __importDefault(require("./routes/datasetAnalysis.routes"));
const paypal_routes_1 = __importDefault(require("./routes/paypal.routes"));
const prediction_routes_1 = __importDefault(require("./routes/prediction.routes"));
const admin_routes_1 = __importDefault(require("./routes/admin.routes"));
// Routes
app.use('/api/v1/auth', auth_routes_1.default);
app.use('/api/v1/users', user_routes_1.default);
app.use('/api/v1/inventory', inventory_routes_1.default);
app.use('/api/v1/sales', sales_routes_1.default);
app.use('/api/v1/analytics', analytics_routes_1.default);
app.use('/api/v1/dataset-analysis', datasetAnalysis_routes_1.default);
app.use('/api/v1/paypal', paypal_routes_1.default);
app.use('/api/v1/predictions', prediction_routes_1.default);
app.use('/api/v1/admin', admin_routes_1.default);
// Error Handling
app.use((err, req, res, next) => {
    err.statusCode = err.statusCode || 500;
    err.status = err.status || 'error';
    res.status(err.statusCode).json({
        status: err.status,
        message: err.message,
        stack: process.env.NODE_ENV === 'development' ? err.stack : undefined,
    });
});
exports.default = app;
