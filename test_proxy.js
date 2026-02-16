const axios = require('axios');


async function testEndpoints() {
    try {
        console.log('Testing dashboard endpoints via frontend proxy...');

        // Login first to get token (optional if backend doesn't enforce it for dev, but good practice)
        // For now assuming test environment might need token or endpoints are protected.
        // Actually, let's just try hitting the endpoint. API might be protected.
        // We will simulate a login first.

        const loginRes = await axios.post('http://localhost:5173/api/v1/auth/login', {
            email: 'admin@nxtpharma.com',
            password: 'admin123'
        });
        const token = loginRes.data.data.accessToken;
        const headers = { Authorization: `Bearer ${token}` };

        console.log('Got token, testing /inventory/status...');
        const invRes = await axios.get('http://localhost:5173/api/v1/inventory/status', { headers });
        console.log('Inventory Status:', invRes.status, 'Keys:', Object.keys(invRes.data));
        if (invRes.data.data) console.log('Data Keys:', Object.keys(invRes.data.data));

    } catch (error) {
        console.error('Endpoint Failed:', error.message);
        if (error.response) {
            console.error('Status:', error.response.status);
            console.error('Data:', error.response.data);
        }
    }
}

testEndpoints();
