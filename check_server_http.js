
const http = require('http');

const req = http.request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/v1/health', // or just /
    method: 'GET',
}, (res) => {
    console.log('STATUS:', res.statusCode);
    res.on('data', (chunk) => { console.log('BODY:', chunk.toString()); });
});

req.on('error', (e) => {
    console.error('problem with request:', e.message);
});

req.end();
