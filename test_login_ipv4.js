async function testLogin() {
    try {
        console.log('Attempting login on 127.0.0.1:5000...');
        const response = await fetch('http://127.0.0.1:5000/api/v1/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                email: 'admin@zenith.com',
                password: 'admin123'
            })
        });

        const data = await response.json();
        console.log(`Status: ${response.status}`);
        console.log('Response:', data);
    } catch (err) {
        console.log('Network Error:', err.message);
    }
}

testLogin();
