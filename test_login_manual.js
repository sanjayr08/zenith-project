const axios = require('axios');

async function testLogin() {
    try {
        console.log('Attempting login...');
        const response = await axios.post('http://localhost:5000/api/v1/auth/login', {
            email: 'admin@nxtpharma.com',
            password: 'admin123'
        });
        console.log('Login Success:', response.data);
    } catch (error) {
        if (error.response) {
            console.log('Login Failed:', error.response.status, error.response.data);
        } else {
            console.log('Login Error:', error.message, error.code);
            if (error.code === 'ECONNREFUSED') {
                console.log('Connection refused! Server is likely not running on port 5000.');
            }
        }
    }
}

testLogin();
