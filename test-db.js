const { Client } = require('pg');
const fs = require('fs');
const path = require('path');

// Read .env manually
const envPath = path.resolve(__dirname, '.env');
let dbUrl = '';

try {
    const envContent = fs.readFileSync(envPath, 'utf8');
    const match = envContent.match(/^DATABASE_URL=(.*)$/m);
    if (match) {
        let val = match[1].trim();
        if (val.startsWith('"') && val.endsWith('"')) val = val.slice(1, -1);
        dbUrl = val;
        console.log('Found DATABASE_URL in .env:', dbUrl.replace(/:[^:@]*@/, ':****@')); // Hide password
    }
} catch (e) {
    console.error('Could not read .env:', e.message);
}

async function testConnection(url) {
    console.log(`Testing connection to: ${url.replace(/:[^:@]*@/, ':****@')}`);
    const client = new Client({ connectionString: url });
    try {
        await client.connect();
        console.log('✅ Connection SUCCESSFUL!');
        await client.end();
        return true;
    } catch (err) {
        console.error('❌ Connection FAILED:', err.message);
        await client.end();
        return false;
    }
}

async function main() {
    // 1. Test .env value
    if (dbUrl) {
        if (await testConnection(dbUrl)) return;
    }

    // 2. Test common variations
    const passwords = ['admin', 'root', '1234', '123456', 'postgres', 'password'];

    for (const pass of passwords) {
        const url = `postgresql://postgres:${pass}@localhost:5432/zenith_pharma`;
        if (await testConnection(url)) {
            console.log('\n!!! FOUND WORKING CREDENTIALS !!!');
            console.log(`Password: ${pass}`);
            return;
        }
    }
}

main();
