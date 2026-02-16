// @ts-nocheck
import { Request, Response, NextFunction } from 'express';
import { AppError } from '../utils/AppError';
import { Role } from '@prisma/client';

export const requireRole = (roles: Role[]) => {
    return (req: Request, res: Response, next: NextFunction) => {
        // User is attached to req by jwt middleware
        const user = (req as any).user;

        if (!user) {
            return next(new AppError('User not authenticated', 401));
        }

        if (!roles.includes(user.role)) {
            return next(new AppError('You do not have permission to perform this action', 403));
        }

        next();
    };
};

export const adminOnly = () => requireRole([Role.ADMIN]);

export const staffOrAdmin = () => requireRole([Role.ADMIN, Role.STAFF]);
