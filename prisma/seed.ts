// @ts-nocheck
import { PrismaClient, Role } from '@prisma/client';
import bcrypt from 'bcryptjs';
import 'dotenv/config';

const prisma = new PrismaClient({
    datasources: {
        db: {
            url: process.env.DATABASE_URL?.replace('localhost', '127.0.0.1')
        }
    }
});

async function main() {
    console.log('🌱 Seeding database...');

    // 1. Create Admin User
    const adminPassword = await bcrypt.hash('admin123', 12);
    const admin = await prisma.user.upsert({
        where: { email: 'admin@nxtpharma.com' },
        update: {
            password: adminPassword,
            role: 'ADMIN',
            isActive: true
        },
        create: {
            email: 'admin@nxtpharma.com',
            name: 'Admin User',
            password: adminPassword,
            role: 'ADMIN',
            isActive: true,
        },
    });
    console.log('✅ Admin user created:', admin.email);

    // 2. Create Staff User
    const staffPassword = await bcrypt.hash('staff123', 12);
    const staff = await prisma.user.upsert({
        where: { email: 'staff@nxtpharma.com' },
        update: {
            password: staffPassword,
            role: 'STAFF',
            isActive: true
        },
        create: {
            email: 'staff@nxtpharma.com',
            name: 'Staff User',
            password: staffPassword,
            role: 'STAFF',
            isActive: true,
        },
    });
    console.log('✅ Staff user created:', staff.email);

    // 3. Create sample Supplier
    const supplier = await prisma.supplier.create({
        data: {
            name: 'Global Pharma',
            contactPerson: 'John Doe',
            email: 'john@globalpharma.com',
            phone: '1234567890',
        },
    });
    console.log('✅ Supplier created:', supplier.name);

    // 4. Create sample Drug
    const drug = await prisma.drug.create({
        data: {
            name: 'Amoxicillin 500mg',
            category: 'Antibiotics',
            description: 'Used for bacterial infections',
            minReorderLevel: 20,
            maxStockLevel: 200,
            manufacturer: 'Global Pharma'
        },
    });
    console.log('✅ Drug created:', drug.name);

    console.log('🚀 Seeding completed!');
}

main()
    .catch((e) => {
        console.error('❌ Seeding failed:', e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
