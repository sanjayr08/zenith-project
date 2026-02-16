const fs = require('fs');
console.log('--- .env Content ---');
console.log(fs.readFileSync('.env', 'utf8'));
console.log('--- schema.prisma Content ---');
console.log(fs.readFileSync('prisma/schema.prisma', 'utf8'));
