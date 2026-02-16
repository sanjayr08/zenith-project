
import { Request, Response, NextFunction } from 'express';
import { PayPalService } from '../services/paypal.service';
import { AppError } from '../utils/AppError';

const paypalService = new PayPalService();

export const requireActiveSubscription = async (req: Request, res: Response, next: NextFunction) => {
    try {
        // @ts-ignore
        const user = req.user;

        if (!user) {
            return next(new AppError('You must be logged in to check subscription status.', 401));
        }

        const subscription = await paypalService.getUserSubscription(user.id);

        if (!subscription || subscription.status !== 'ACTIVE') {
            return next(new AppError('This feature requires an ACTIVE subscription.', 403));
        }

        next();
    } catch (error) {
        next(error);
    }
};
