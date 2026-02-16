import prisma from './src/prismaClient';
console.log(Object.keys(prisma).filter(k => !k.startsWith('_')));
process.exit(0);
