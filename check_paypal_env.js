
require('dotenv').config();

console.log('--- Checking Environment Variables ---');
console.log('PAYPAL_CLIENT_ID Exists:', !!process.env.PAYPAL_CLIENT_ID);
console.log('PAYPAL_SECRET Exists:', !!process.env.PAYPAL_SECRET);
console.log('PAYPAL_BASE_URL:', process.env.PAYPAL_BASE_URL);

if (process.env.PAYPAL_CLIENT_ID) {
    console.log('First 4 chars of CLIENT_ID:', process.env.PAYPAL_CLIENT_ID.substring(0, 4));
}
