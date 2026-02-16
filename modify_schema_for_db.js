const fs = require('fs');
const path = require('path');

// 1. Read .env for DATABASE_URL
const envPath = path.resolve(__dirname, '.env');
const envContent = fs.readFileSync(envPath, 'utf8');
let databaseUrl = '';

envContent.split('\n').forEach((line, index) => {
    const match = line.match(/^DATABASE_URL=(.*)$/);
    if (match) {
        let val = match[1].trim();
        if (val.startsWith('"') && val.endsWith('"')) {
            val = val.slice(1, -1);
        }
        console.log(`Found DATABASE_URL at line ${index + 1}: ${val}`);
        databaseUrl = val;
    }
});

if (!databaseUrl) {
    console.error('DATABASE_URL not found in .env');
    process.exit(1);
}

console.log(`Using FINAL DATABASE_URL: ${databaseUrl}`);

// 2. Read schema.prisma
const schemaPath = path.resolve(__dirname, 'prisma/schema.prisma');
let schemaContent = fs.readFileSync(schemaPath, 'utf8');

// 3. Replace env("DATABASE_URL")
if (schemaContent.includes('env("DATABASE_URL")')) {
    schemaContent = schemaContent.replace('env("DATABASE_URL")', `"${databaseUrl}"`);
    console.log('Replaced env("DATABASE_URL") with hardcoded URL.');
} else {
    console.log('Schema already has hardcoded URL or different format.');
}

// 4. Write back
fs.writeFileSync(schemaPath, schemaContent);
console.log('Updated schema.prisma');
