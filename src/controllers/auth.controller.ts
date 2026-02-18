// @ts-nocheck
import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import prisma from '../prismaClient';
import { AppError } from '../utils/AppError';
import { catchAsync } from '../utils/catchAsync';
import EmailService from '../services/EmailService';
import { welcomeEmailTemplate } from '../templates/authEmail';

export const login = catchAsync(async (req: Request, res: Response) => {
    const { email, password } = req.body;

    if (!email || !password) {
        throw new AppError('Please provide email and password', 400);
    }

    // 1. Find user (Prisma only)
    const user = await prisma.user.findUnique({
        where: { email }
    });

    // 2. Verify existence and password
    if (!user || !(await bcrypt.compare(password, user.password))) {
        throw new AppError('Incorrect email or password', 401);
    }

    if (!user.isActive) {
        throw new AppError('Your account has been deactivated. Please contact an administrator.', 401);
    }

    // 3. Issue JWT
    const token = jwt.sign(
        { id: user.id, role: user.role },
        process.env.JWT_SECRET || 'secret',
        { expiresIn: '24h' }
    );

    // 4. Send response
    res.status(200).json({
        status: 'success',
        data: {
            accessToken: token,
            user: {
                id: user.id,
                email: user.email,
                name: user.name,
                role: user.role
            }
        }
    });
});

export const register = catchAsync(async (req: Request, res: Response) => {
    const { name, email, password, role } = req.body;

    const hashedPassword = await bcrypt.hash(password, 12);

    const newUser = await prisma.user.create({
        data: {
            name,
            email,
            password: hashedPassword,
            role: role || 'STAFF',
            isActive: true
        }
    });

    // Send welcome email (non-blocking)
    try {
        const loginUrl = process.env.FRONTEND_URL
            ? `${process.env.FRONTEND_URL}/login`
            : undefined;

        const emailHtml = welcomeEmailTemplate({
            name: newUser.name,
            email: newUser.email,
            role: newUser.role,
            loginUrl
        });

        await EmailService.sendEmail(
            newUser.email,
            `Welcome to Zenith Pharmacy - ${newUser.name}`,
            emailHtml,
            'authEmail'
        );
    } catch (emailError) {
        console.error('[Auth] Failed to send welcome email:', emailError);
        // Don't fail registration if email fails
    }

    res.status(201).json({
        status: 'success',
        user: {
            id: newUser.id,
            email: newUser.email,
            name: newUser.name,
            role: newUser.role
        }
    });
});
