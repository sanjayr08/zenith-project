"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const app_1 = __importDefault(require("./app"));
const prismaClient_1 = __importDefault(require("./prismaClient"));
const PORT = process.env.PORT || 5000;
async function start() {
    try {
        // Test Prisma Connection
        await prismaClient_1.default.$connect();
        console.log('✅ Connected to PostgreSQL via Prisma');
        app_1.default.listen(PORT, () => {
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
