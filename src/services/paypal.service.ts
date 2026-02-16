
import { PrismaClient, SubscriptionStatus } from '@prisma/client';
import prisma from '../prismaClient';
import { AppError } from '../utils/AppError';
import { cancelSubscriptionInPayPal, getSubscriptionDetails } from '../utils/paypal';

export class PayPalService {
    /**
     * Creates a PENDING subscription record
     */
    async createPendingSubscription(userId: string, subscriptionId: string, planId: string) {
        const existing = await prisma.subscription.findUnique({
            where: { subscriptionId },
        });

        if (existing) {
            throw new AppError('Subscription ID already exists', 400);
        }

        // Deactivate any existing active subscriptions for this user to avoid double billing?
        // For now, let's just allow it, or maybe mark old ones as CANCELLED locally if we want strictly one per user.
        // Rule: "Restricts premium features to active subscribers". Implementation: Just check if *any* is active.

        return await prisma.subscription.create({
            data: {
                userId,
                subscriptionId,
                planId,
                status: SubscriptionStatus.PENDING,
            },
        });
    }

    /**
     * Gets the current subscription status for a user
     */
    async getUserSubscription(userId: string) {
        return await prisma.subscription.findFirst({
            where: {
                userId,
                status: {
                    in: [SubscriptionStatus.ACTIVE, SubscriptionStatus.PENDING]
                }
            },
            orderBy: { createdAt: 'desc' }
        });
    }

    /**
     * Cancels the user's active subscription
     */
    async cancelSubscription(userId: string) {
        const subscription = await prisma.subscription.findFirst({
            where: {
                userId,
                status: SubscriptionStatus.ACTIVE
            }
        });

        if (!subscription) {
            throw new AppError('No active subscription found', 404);
        }

        // 1. Cancel in PayPal
        await cancelSubscriptionInPayPal(subscription.subscriptionId);

        // 2. Update DB
        return await prisma.subscription.update({
            where: { id: subscription.id },
            data: { status: SubscriptionStatus.CANCELLED }
        });
    }

    /**
     * Handles PayPal Webhook Events
     */
    async handleWebhookEvent(eventType: string, resource: any) {
        console.log(`🔔 Processing PayPal Webhook: ${eventType}`);

        try {
            switch (eventType) {
                case 'BILLING.SUBSCRIPTION.ACTIVATED':
                    await this.handleSubscriptionActivated(resource);
                    break;

                case 'BILLING.SUBSCRIPTION.CANCELLED':
                    await this.handleSubscriptionCancelled(resource);
                    break;

                case 'BILLING.SUBSCRIPTION.SUSPENDED':
                    await this.handleSubscriptionSuspended(resource);
                    break;

                case 'PAYMENT.SALE.COMPLETED':
                    await this.handlePaymentCompleted(resource);
                    break;

                default:
                    console.log(`ℹ️ Unhandled event type: ${eventType}`);
            }
        } catch (error) {
            console.error(`❌ Error handling webhook ${eventType}:`, error);
            // Don't throw, just log, so we don't spam PayPal with 500s if it's a logic error
        }
    }

    private async handleSubscriptionActivated(resource: any) {
        const subscriptionId = resource.id;
        const startTime = resource.start_time;
        // next_billing_time might be in billing_info
        const nextBillingTime = resource.billing_info?.next_billing_time;

        console.log(`✅ Activating subscription: ${subscriptionId}`);

        await prisma.subscription.updateMany({
            where: { subscriptionId },
            data: {
                status: SubscriptionStatus.ACTIVE,
                startDate: new Date(startTime),
                nextBillingDate: nextBillingTime ? new Date(nextBillingTime) : null
            }
        });
    }

    private async handleSubscriptionCancelled(resource: any) {
        const subscriptionId = resource.id;
        console.log(`⚠️ Cancelling subscription: ${subscriptionId}`);

        await prisma.subscription.updateMany({
            where: { subscriptionId },
            data: { status: SubscriptionStatus.CANCELLED }
        });
    }

    private async handleSubscriptionSuspended(resource: any) {
        const subscriptionId = resource.id;
        console.log(`⛔ Suspending subscription: ${subscriptionId}`);

        await prisma.subscription.updateMany({
            where: { subscriptionId },
            data: { status: SubscriptionStatus.SUSPENDED }
        });
    }

    private async handlePaymentCompleted(resource: any) {
        const subscriptionId = resource.billing_agreement_id; // For subscriptions, this is the sub ID
        const saleId = resource.id;
        const amount = resource.amount?.total;
        const currency = resource.amount?.currency;
        const createTime = resource.create_time;

        if (!subscriptionId) {
            console.log('Skipping payment sale without subscription ID');
            return;
        }

        // Check for duplicate payment (Idempotency)
        const existingPayment = await prisma.payment.findUnique({
            where: { paypalSaleId: saleId }
        });

        if (existingPayment) {
            console.log(`ℹ️ Payment ${saleId} already processed.`);
            return;
        }

        // Ensure subscription exists (Webhook might arrive before we saved PENDING if purely relying on frontend, 
        // but we save PENDING first generally. If not found, we might want to fetch details or create a placeholder?
        // For now, assume it exists or fail gracefully.)
        const subscription = await prisma.subscription.findUnique({
            where: { subscriptionId }
        });

        if (!subscription) {
            console.error(`❌ Payment received for unknown subscription: ${subscriptionId}`);
            // Optional: Fetch details from PayPal and create record? 
            return;
        }

        await prisma.payment.create({
            data: {
                subscriptionId,
                paypalSaleId: saleId,
                amount: amount,
                currency: currency,
                paidAt: new Date(createTime)
            }
        });

        console.log(`💰 Payment verified and recorded: ${saleId} for ${amount} ${currency}`);

        // Also update next billing date if available in this payload? Usually Subscription Activated/Updated handles that.
        // But we can ensure status is ACTIVE
        if (subscription.status !== SubscriptionStatus.ACTIVE) {
            await prisma.subscription.update({
                where: { subscriptionId },
                data: { status: SubscriptionStatus.ACTIVE }
            });
        }
    }
}
