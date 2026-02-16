
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function testFEFO() {
    console.log('🧪 Starting FEFO Test...');

    // 1. Setup Test Data
    const drugName = `Test Drug ${Date.now()}`;
    const drug = await prisma.drug.create({
        data: {
            name: drugName,
            category: 'Test',
            manufacturer: 'Test Pharma'
        }
    });
    console.log(`✅ Created Drug: ${drugName}`);

    // Batch A: Expires tomorrow (Old stock)
    const batchA = await prisma.purchaseBatch.create({
        data: {
            batchNumber: 'BATCH-A',
            drugId: drug.id,
            expiryDate: new Date(Date.now() + 24 * 60 * 60 * 1000), // Tomorrow
            quantityReceived: 10,
            quantityRemaining: 10, // Available: 10
            unitCost: 10
        }
    });

    // Batch B: Expires in 30 days (New stock)
    const batchB = await prisma.purchaseBatch.create({
        data: {
            batchNumber: 'BATCH-B',
            drugId: drug.id,
            expiryDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days later
            quantityReceived: 20,
            quantityRemaining: 20, // Available: 20
            unitCost: 10
        }
    });

    console.log(`✅ Created Batch A (Qty: 10, Expires Tomorrow) and Batch B (Qty: 20, Expires Next Month)`);

    // 2. Perform Sale (Qty: 15)
    // Should take 10 from A and 5 from B
    console.log('🔄 simulatiing Sale of 15 units...');

    // We need to call the service directly or via API. 
    // Since we are mocking the context to just test logic, let's try calling service logic directly mock-style if possible 
    // OR we can just use the same logic locally to verify the behavior if we can't easily import the service in JS.
    // However, to strictly verify the CODE we wrote, we should try to hit the API or import the service.
    // Let's hitting the API. We need a valid token.

    // For this standalone script to be simple, let's verify the SERVICE implementation by importing it if we were in TS.
    // Since we are in JS, let's use the API approach.
    // FIRST: Get Admin Token
    const axios = require('axios');
    let token;
    try {
        const login = await axios.post('http://localhost:5000/api/v1/auth/login', {
            email: 'admin@nxtpharma.com',
            password: 'admin123'
        });
        token = login.data.data.accessToken;
        console.log('✅ Got Admin Token');
    } catch (e) {
        console.error('❌ Login Failed:', e.message);
        return;
    }

    try {
        const saleResponse = await axios.post('http://localhost:5000/api/v1/sales', {
            items: [{
                drugId: drug.id,
                quantity: 15,
                sellingPrice: 50
            }]
        }, {
            headers: { Authorization: `Bearer ${token}` }
        });
        console.log('✅ Sale Successful:', saleResponse.status);
    } catch (e) {
        console.error('❌ Sale Failed:', e.response ? e.response.data : e.message);
        return;
    }

    // 3. Verify Deductions
    const updatedBatchA = await prisma.purchaseBatch.findUnique({ where: { id: batchA.id } });
    const updatedBatchB = await prisma.purchaseBatch.findUnique({ where: { id: batchB.id } });

    console.log(`\n📊 Verification Results:`);
    console.log(`Batch A (Old) Remaining: ${updatedBatchA.quantityRemaining} (Expected: 0)`);
    console.log(`Batch B (New) Remaining: ${updatedBatchB.quantityRemaining} (Expected: 15)`);

    if (updatedBatchA.quantityRemaining === 0 && updatedBatchB.quantityRemaining === 15) {
        console.log('✨ FEFO LOGIC WORKS PERFECTLY!');
    } else {
        console.error('❌ FEFO LOGIC FAILED');
    }

    // 4. Verify Inventory Movements
    const movements = await prisma.inventoryMovement.findMany({
        where: { OR: [{ batchId: batchA.id }, { batchId: batchB.id }] }
    });
    console.log(`Inventory Movements Created: ${movements.length} (Expected: 2)`);

    // Cleanup
    // await prisma.inventoryMovement.deleteMany({ where: { OR: [{ batchId: batchA.id }, { batchId: batchB.id }] } });
    // await prisma.purchaseBatch.deleteMany({ where: { drugId: drug.id } });
    // await prisma.drug.delete({ where: { id: drug.id } });
    console.log('🧹 Cleanup omitted for inspection');
}

testFEFO();
