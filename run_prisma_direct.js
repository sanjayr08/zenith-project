const fs = require('fs');
const { exec } = require('child_process');
const path = require('path');

// 1. Read .env
const envPath = path.resolve(__dirname, '.env');
const envContent = fs.readFileSync(envPath, 'utf8');

const envVars = { ...process.env };

envContent.split('\n').forEach(line => {
    const match = line.match(/^DATABASE_URL=(.*)$/);
    if (match) {
        let val = match[1].trim();
        if (val.startsWith('"') && val.endsWith('"')) {
            val = val.slice(1, -1);
        }
        // Force 127.0.0.1 instead of localhost
        val = val.replace('localhost', '127.0.0.1');
        envVars.DATABASE_URL = val;
        console.log('Set DATABASE_URL:', val.replace(/:[^:@]*@/, ':****@')); // Log masked
    }
});

// 2. Find Prisma Binary
const prismaBin = path.join(__dirname, 'node_modules', '.bin', 'prisma.cmd');

// 3. Run Command
const args = process.argv.slice(2).join(' '); // e.g., "generate"
console.log(`Running: ${prismaBin} ${args}`);

const child = exec(`"${prismaBin}" ${args}`, { env: envVars });

child.stdout.on('data', data => console.log(data));
child.stderr.on('data', data => console.error(data));

child.on('close', code => {
    console.log(`Child process exited with code ${code}`);
    process.exit(code);
});
