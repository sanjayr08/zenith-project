"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getMetadata = exports.addBatch = exports.getExpiryRisk = exports.getStatus = void 0;
const InventoryService_1 = require("../services/InventoryService");
const catchAsync_1 = require("../utils/catchAsync");
exports.getStatus = (0, catchAsync_1.catchAsync)(async (req, res) => {
    const status = await InventoryService_1.InventoryService.getStatus();
    res.status(200).json({
        status: 'success',
        data: status
    });
});
exports.getExpiryRisk = (0, catchAsync_1.catchAsync)(async (req, res) => {
    const risk = await InventoryService_1.InventoryService.getExpiryRisk();
    res.status(200).json({
        status: 'success',
        data: risk
    });
});
exports.addBatch = (0, catchAsync_1.catchAsync)(async (req, res) => {
    const batch = await InventoryService_1.InventoryService.addBatch(req.body);
    res.status(201).json({
        status: 'success',
        data: batch
    });
});
exports.getMetadata = (0, catchAsync_1.catchAsync)(async (req, res) => {
    const metadata = await InventoryService_1.InventoryService.getMetadata();
    res.status(200).json({
        status: 'success',
        data: metadata
    });
});
