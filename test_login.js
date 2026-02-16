
const axios = require('axios');

async function testLogin() {
    try {
        const response = await axios.post('http://localhost:5000/api/v1/auth/login', {
            email: 'admin@nxtpharma.com',
            password: 'admin123'
        });
        console.log('Login Success:', response.status);
    } catch (error) {
        if (error.response) {
            console.log('Response Error:', error.response.status, error.response.data);
        } else if (error.request) {
            console.log('No Response:', error.message);
        } else {
            console.log('Error setup:', error.message);
        }
    }
}

testLogin();
