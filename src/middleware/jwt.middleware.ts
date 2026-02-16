// @ts-nocheck
import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import prisma from '../prismaClient';
import { AppError } from '../utils/AppError';
import { catchAsync } from '../utils/catchAsync';

interface JwtPayload {
    id: string;
    role: string;
}

export const protect = catchAsync(async (req: Request, res: Response, next: NextFunction) => {
    // 1. Get token
    let token;
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
        token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
        return next(new AppError('You are not logged in! Please log in to get access.', 401));
    }

    // 2. Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'secret') as JwtPayload;

    // 3. Check if user still exists
    const currentUser = await prisma.user.findUnique({
        where: { id: decoded.id }
    });

    if (!currentUser) {
        return next(new AppError('The user belonging to this token no longer exists.', 401));
    }

    // 4. Check if user is active
    if (!currentUser.isActive) {
        return next(new AppError('Your account has been deactivated. Please contact an administrator.', 401));
    }

    // 4. Grant access
    (req as any).user = currentUser;
    next();
});

export const restrictTo = (...roles: string[]) => {
    return (req: Request, res: Response, next: NextFunction) => {
        if (!roles.includes((req as any).user.role)) {
            return next(new AppError('You do not have permission to perform this action', 403));
        }
        next();
    };
};
