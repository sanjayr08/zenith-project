const fs = require('fs');
const { exec } = require('child_process');
const path = require('path');

// 1. Read .env
const envPath = path.resolve(__dirname, '.env');
const envContent = fs.readFileSync(envPath, 'utf8');

const envVars = { ...process.env };

envContent.split('\n').forEach(line => {
    const match = line.match(/^([^=]+)=(.*)$/);
    if (match) {
        const key = match[1].trim();
        let value = match[2].trim();
        // Remove quotes if present
        if (value.startsWith('"') && value.endsWith('"')) {
            value = value.slice(1, -1);
        }
        envVars[key] = value;
    }
});

console.log('Running Prisma with DATABASE_URL:', envVars.DATABASE_URL ? 'FOUND (Length: ' + envVars.DATABASE_URL.length + ')' : 'NOT FOUND');

// 2. Run Command
const commandArgs = process.argv.slice(2);
const prismaBin = path.join(__dirname, 'node_modules', '.bin', 'prisma.cmd');

console.log('Spawning:', prismaBin, commandArgs.join(' '));

const child = exec(`"${prismaBin}" ${commandArgs.join(' ')}`, { env: envVars });

child.stdout.on('data', data => console.log(data));
child.stderr.on('data', data => console.error(data));

child.on('close', code => {
    console.log(`Child process exited with code ${code}`);
    process.exit(code);
});
