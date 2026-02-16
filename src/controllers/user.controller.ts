// @ts-nocheck
import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import prisma from '../prismaClient';
import { catchAsync } from '../utils/catchAsync';
import { AppError } from '../utils/AppError';
import { Role } from '@prisma/client';

export const createUser = catchAsync(async (req: Request, res: Response) => {
    const { name, email, password, role } = req.body;

    // Check if email already exists
    const existingUser = await prisma.user.findUnique({
        where: { email }
    });

    if (existingUser) {
        throw new AppError('Email already in use', 400);
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const newUser = await prisma.user.create({
        data: {
            name,
            email,
            password: hashedPassword,
            role: role || Role.STAFF,
            isActive: true
        }
    });

    // Remove password from response
    const { password: _, ...userWithoutPassword } = newUser;

    res.status(201).json({
        status: 'success',
        data: {
            user: userWithoutPassword
        }
    });
});

export const getAllUsers = catchAsync(async (req: Request, res: Response) => {
    const users = await prisma.user.findMany({
        select: {
            id: true,
            name: true,
            email: true,
            role: true,
            isActive: true,
            createdAt: true
        }
    });

    res.status(200).json({
        status: 'success',
        results: users.length,
        data: {
            users
        }
    });
});

export const updateUserStatus = catchAsync(async (req: Request, res: Response) => {
    const { id } = req.params;
    const { isActive } = req.body;

    const user = await prisma.user.update({
        where: { id },
        data: { isActive },
        select: {
            id: true,
            name: true,
            email: true,
            role: true,
            isActive: true
        }
    });

    res.status(200).json({
        status: 'success',
        data: {
            user
        }
    });
});
