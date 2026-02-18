"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// @ts-nocheck
const http_1 = __importDefault(require("http"));
const app_1 = __importDefault(require("./app"));
const prismaClient_1 = __importDefault(require("./prismaClient"));
const socket_1 = require("./socket");
const analyticsEmailJob_1 = __importDefault(require("./jobs/analyticsEmailJob"));
const PORT = process.env.PORT || 5000;
const server = http_1.default.createServer(app_1.default);
// Initialize Socket.IO
(0, socket_1.initSocket)(server);
// Initialize scheduled jobs
analyticsEmailJob_1.default.scheduleWeeklyDigest();
async function start() {
    try {
        // Test Prisma Connection
        await prismaClient_1.default.$connect();
        console.log('✅ Connected to PostgreSQL via Prisma');
        server.listen(PORT, () => {
            console.log(`🚀 Server running on port ${PORT}`);
        });
    }
    catch (err) {
        console.error('❌ Failed to connect to database:', err);
        process.exit(1);
    }
}
start();
process.on('unhandledRejection', (err) => {
    console.log('UNHANDLED REJECTION! 💥 Shutting down...');
    console.log(err.name, err.message);
    process.exit(1);
});
