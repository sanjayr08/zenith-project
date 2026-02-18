// @ts-nocheck
import http from 'http';
import app from './app';
import prisma from './prismaClient';
import { initSocket } from './socket';
import AnalyticsEmailJob from './jobs/analyticsEmailJob';

const PORT = process.env.PORT || 5000;
const server = http.createServer(app);

// Initialize Socket.IO
initSocket(server);

// Initialize scheduled jobs
AnalyticsEmailJob.scheduleWeeklyDigest();

async function start() {
    try {
        // Test Prisma Connection
        await prisma.$connect();
        console.log('✅ Connected to PostgreSQL via Prisma');

        server.listen(PORT, () => {
            console.log(`🚀 Server running on port ${PORT}`);
        });
    } catch (err) {
        console.error('❌ Failed to connect to database:', err);
        process.exit(1);
    }
}

start();

process.on('unhandledRejection', (err: any) => {
    console.log('UNHANDLED REJECTION! 💥 Shutting down...');
    console.log(err.name, err.message);
    process.exit(1);
});
