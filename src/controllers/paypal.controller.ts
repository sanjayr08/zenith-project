
import { Request, Response, NextFunction } from 'express';
import { PayPalService } from '../services/paypal.service';
import { verifyWebhookSignature } from '../utils/paypal';
import { AppError } from '../utils/AppError';

const paypalService = new PayPalService();

export class PayPalController {
    /**
     * Save a new subscription (Initial PENDING state)
     */
    async createSubscription(req: Request, res: Response, next: NextFunction) {
        try {
            const { subscriptionId, planId } = req.body;
            // @ts-ignore
            const userId = req.user?.id;

            if (!subscriptionId || !planId) {
                throw new AppError('Missing subscriptionId or planId', 400);
            }

            const subscription = await paypalService.createPendingSubscription(userId, subscriptionId, planId);

            res.status(201).json({
                status: 'success',
                data: { subscription }
            });
        } catch (error) {
            next(error);
        }
    }

    /**
     * Cancel the user's subscription
     */
    async cancelSubscription(req: Request, res: Response, next: NextFunction) {
        try {
            // @ts-ignore
            const userId = req.user?.id;

            await paypalService.cancelSubscription(userId);

            res.status(200).json({
                status: 'success',
                message: 'Subscription cancelled successfully'
            });
        } catch (error) {
            next(error);
        }
    }

    /**
     * Get current subscription status
     */
    async getSubscriptionStatus(req: Request, res: Response, next: NextFunction) {
        try {
            // @ts-ignore
            const userId = req.user?.id;

            const subscription = await paypalService.getUserSubscription(userId);

            res.status(200).json({
                status: 'success',
                data: {
                    active: subscription?.status === 'ACTIVE',
                    details: subscription
                }
            });
        } catch (error) {
            next(error);
        }
    }

    /**
     * Handle PayPal Webhooks
     */
    async handleWebhook(req: Request, res: Response, next: NextFunction) {
        try {
            // Verify signature
            const isValid = await verifyWebhookSignature(req.headers, req.body);

            if (!isValid) {
                console.warn('⚠️ Invalid PayPal Webhook Signature');
                // PayPal expects 200 even if we reject logic, but standard practice for invalid sig is 400/401. 
                // However, blocking invalid ones is critical.
                return res.status(400).send('Invalid Signature');
            }

            const { event_type, resource } = req.body;
            await paypalService.handleWebhookEvent(event_type, resource);

            res.status(200).send('Webhook Received');
        } catch (error) {
            // Webhooks should return 200 generally to stop retries if logic fails, but for signature failure 400 is ok.
            // If internal error, maybe 500 to retry?
            // Let's log and return 200 to avoid infinite retry loops for logic bugs.
            console.error('Webhook Error:', error);
            res.status(200).send('Webhook Processed with Error');
        }
    }
}
