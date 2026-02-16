const { Role, PrismaClient } = require('@prisma/client');
console.log('Role Enum:', JSON.stringify(Role));
const prisma = new PrismaClient();
// Prisma Client properties are usually dynamically defined on direct properties or $delegate
// checking standard properties for models
const keys = Object.keys(prisma);
// Note: models are usually camelCase properties on the instance
// But internal properties starting with _ or $ exist too.
// We'll check if we can access them.
console.log('purchaseBatch defined:', typeof prisma.purchaseBatch);
console.log('drug defined:', typeof prisma.drug);
console.log('sale defined:', typeof prisma.sale);
