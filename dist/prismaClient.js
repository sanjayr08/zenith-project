"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
// @ts-nocheck
require("dotenv/config");
const client_1 = require("@prisma/client");
// Force usage of IPv4 for localhost if needed, or rely on env
if (process.env.DATABASE_URL) {
    process.env.DATABASE_URL = process.env.DATABASE_URL.replace('localhost', '127.0.0.1');
}
const prisma = new client_1.PrismaClient();
exports.default = prisma;
