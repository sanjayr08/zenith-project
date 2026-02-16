// @ts-nocheck
import 'dotenv/config';
import { PrismaClient } from '@prisma/client';

// Force usage of IPv4 for localhost if needed, or rely on env
if (process.env.DATABASE_URL) {
    process.env.DATABASE_URL = process.env.DATABASE_URL.replace('localhost', '127.0.0.1');
}

const prisma = new PrismaClient();

export default prisma;
