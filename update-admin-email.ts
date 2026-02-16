import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function updateAdminEmail() {
    try {
        console.log('🔄 Updating admin email...');

        // Update the admin user email
        const updatedUser = await prisma.user.update({
            where: { email: 'admin@zenith.com' },
            data: { email: 'admin@nxtpharma.com' }
        });

        console.log('✅ Admin email updated successfully!');
        console.log('New email:', updatedUser.email);
    } catch (error: any) {
        if (error.code === 'P2025') {
            console.log('⚠️  User with email admin@zenith.com not found.');
            console.log('Checking if admin@nxtpharma.com already exists...');

            const existingUser = await prisma.user.findUnique({
                where: { email: 'admin@nxtpharma.com' }
            });

            if (existingUser) {
                console.log('✅ User admin@nxtpharma.com already exists!');
            } else {
                console.log('❌ No admin user found. Please run: npm run seed');
            }
        } else {
            console.error('❌ Error:', error.message);
        }
    } finally {
        await prisma.$disconnect();
    }
}

updateAdminEmail();
