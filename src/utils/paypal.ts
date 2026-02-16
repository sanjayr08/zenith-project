import axios from 'axios';
import { AppError } from './AppError';

const PAYPAL_BASE_URL = process.env.PAYPAL_BASE_URL || 'https://api-m.sandbox.paypal.com';
const PAYPAL_CLIENT_ID = process.env.PAYPAL_CLIENT_ID;
const PAYPAL_SECRET = process.env.PAYPAL_SECRET;
const PAYPAL_WEBHOOK_ID = process.env.PAYPAL_WEBHOOK_ID;

if (!PAYPAL_CLIENT_ID || !PAYPAL_SECRET) {
    console.warn('⚠️ PayPal credentials (PAYPAL_CLIENT_ID, PAYPAL_SECRET) are missing from .env');
}

let accessToken: string | null = null;
let tokenExpiry = 0;

/**
 * Fetches or refreshes PayPal OAuth 2.0 Access Token
 */
export async function getAccessToken(): Promise<string> {
    if (accessToken && Date.now() < tokenExpiry) {
        return accessToken;
    }

    try {
        const auth = Buffer.from(`${PAYPAL_CLIENT_ID}:${PAYPAL_SECRET}`).toString('base64');
        const response = await axios.post(
            `${PAYPAL_BASE_URL}/v1/oauth2/token`,
            'grant_type=client_credentials',
            {
                headers: {
                    Authorization: `Basic ${auth}`,
                    'Content-Type': 'application/x-www-form-urlencoded',
                },
            }
        );

        accessToken = response.data.access_token;
        // Expire token 1 minute early to be safe
        tokenExpiry = Date.now() + (response.data.expires_in * 1000) - 60000;
        return accessToken as string;
    } catch (error: any) {
        console.error('❌ Failed to get PayPal access token:', error.response?.data || error.message);
        throw new AppError('PayPal Authentication Failed', 500);
    }
}

/**
 * Verifies webhook signature using PayPal's API
 */
export async function verifyWebhookSignature(headers: any, body: any): Promise<boolean> {
    if (!PAYPAL_WEBHOOK_ID) {
        console.warn('⚠️ PAYPAL_WEBHOOK_ID is missing. Skipping verification (UNSAFE in production).');
        return false;
    }

    try {
        const token = await getAccessToken();
        const response = await axios.post(
            `${PAYPAL_BASE_URL}/v1/notifications/verify-webhook-signature`,
            {
                auth_algo: headers['paypal-auth-algo'],
                cert_url: headers['paypal-cert-url'],
                transmission_id: headers['paypal-transmission-id'],
                transmission_sig: headers['paypal-transmission-sig'],
                transmission_time: headers['paypal-transmission-time'],
                webhook_id: PAYPAL_WEBHOOK_ID,
                webhook_event: body
            },
            {
                headers: {
                    Authorization: `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            }
        );

        return response.data.verification_status === 'SUCCESS';
    } catch (error: any) {
        console.error('❌ Webhook verification failed:', error.response?.data || error.message);
        return false;
    }
}

/**
 * Cancels a subscription via PayPal API
 */
export async function cancelSubscriptionInPayPal(subscriptionId: string, reason: string = 'User requested cancellation') {
    const token = await getAccessToken();
    try {
        await axios.post(
            `${PAYPAL_BASE_URL}/v1/billing/subscriptions/${subscriptionId}/cancel`,
            { reason },
            {
                headers: {
                    Authorization: `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            }
        );
        return true;
    } catch (error: any) {
        console.error(`❌ Failed to cancel subscription ${subscriptionId}:`, error.response?.data || error.message);
        throw new AppError('Failed to cancel subscription with PayPal', 500);
    }
}

/**
 * Gets subscription details from PayPal
 */
export async function getSubscriptionDetails(subscriptionId: string) {
    const token = await getAccessToken();
    try {
        const response = await axios.get(
            `${PAYPAL_BASE_URL}/v1/billing/subscriptions/${subscriptionId}`,
            {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            }
        );
        return response.data;
    } catch (error: any) {
        console.error(`❌ Failed to get subscription details ${subscriptionId}:`, error.response?.data || error.message);
        throw new AppError('Failed to fetch subscription details', 500);
    }
}
