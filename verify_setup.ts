
import prisma from './src/prismaClient';
import { getAccessToken } from './src/utils/paypal';

async function main() {
    console.log('--- Verifying PayPal Setup ---');

    // 1. Check Database Schema Access
    try {
        // Attempt to count subscriptions. If model doesn't exist on client, this throws or fails to compile if checked statically
        // @ts-ignore
        const count = await prisma.subscription.count();
        console.log(`✅ Database connection successful. Subscription count: ${count}`);
    } catch (e: any) {
        console.error('❌ Database check failed. Prisma Client might not be generated correctly or DB is unreachable.');
        console.error(e.message);
    }

    // 2. Check PayPal Auth
    try {
        if (process.env.PAYPAL_CLIENT_ID && process.env.PAYPAL_SECRET) {
            console.log('Testing PayPal Authentication...');
            const token = await getAccessToken();
            if (token) {
                console.log(`✅ PayPal Auth successful. Token received.`);
            }
        } else {
            console.log('⚠️ PayPal Credentials (PAYPAL_CLIENT_ID, PAYPAL_SECRET) not found in env. Skipping Auth check.');
        }
    } catch (e: any) {
        console.error('❌ PayPal Auth check failed:');
        console.error(e.message);
    }
}

main()
    .catch((e) => console.error(e))
    .finally(() => prisma.$disconnect());
