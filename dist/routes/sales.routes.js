"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const sales_controller_1 = require("../controllers/sales.controller");
const jwt_middleware_1 = require("../middleware/jwt.middleware");
const router = (0, express_1.Router)();
// Protect all routes
router.use(jwt_middleware_1.protect);
router.get('/analytics', sales_controller_1.SalesController.getAnalytics);
router.post('/', sales_controller_1.SalesController.createSale);
exports.default = router;
