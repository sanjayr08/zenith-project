const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const keys = Object.keys(prisma).filter(k => !k.startsWith('_'));
console.log('Detected Models:', keys);
const expected = ['inventoryBatch', 'salesTransaction', 'salesItem', 'inventoryMovement'];
expected.forEach(m => {
    console.log(`Model ${m}: ${prisma[m] ? 'FOUND' : 'MISSING'}`);
});
process.exit(0);
