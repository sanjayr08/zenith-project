import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function fixAdmin() {
    try {
        console.log('🔍 Checking existing users...');

        const allUsers = await prisma.user.findMany();
        console.log('Found users:', allUsers.map(u => ({ email: u.email, role: u.role })));

        // Check if nxtpharma admin exists
        let admin = await prisma.user.findUnique({
            where: { email: 'admin@nxtpharma.com' }
        });

        if (admin) {
            console.log('✅ Admin user admin@nxtpharma.com already exists!');
        } else {
            console.log('📝 Creating admin@nxtpharma.com...');
            const adminPassword = await bcrypt.hash('admin123', 12);
            admin = await prisma.user.create({
                data: {
                    email: 'admin@nxtpharma.com',
                    name: 'Admin User',
                    password: adminPassword,
                    role: 'ADMIN',
                }
            });
            console.log('✅ Admin user created successfully!');
        }

        console.log('\n🎉 You can now login with:');
        console.log('   Email: admin@nxtpharma.com');
        console.log('   Password: admin123');

    } catch (error: any) {
        console.error('❌ Error:', error.message);
    } finally {
        await prisma.$disconnect();
    }
}

fixAdmin();
