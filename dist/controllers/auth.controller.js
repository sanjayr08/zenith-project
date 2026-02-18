"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.register = exports.login = void 0;
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const prismaClient_1 = __importDefault(require("../prismaClient"));
const AppError_1 = require("../utils/AppError");
const catchAsync_1 = require("../utils/catchAsync");
const EmailService_1 = __importDefault(require("../services/EmailService"));
const authEmail_1 = require("../templates/authEmail");
exports.login = (0, catchAsync_1.catchAsync)(async (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) {
        throw new AppError_1.AppError('Please provide email and password', 400);
    }
    // 1. Find user (Prisma only)
    const user = await prismaClient_1.default.user.findUnique({
        where: { email }
    });
    // 2. Verify existence and password
    if (!user || !(await bcryptjs_1.default.compare(password, user.password))) {
        throw new AppError_1.AppError('Incorrect email or password', 401);
    }
    if (!user.isActive) {
        throw new AppError_1.AppError('Your account has been deactivated. Please contact an administrator.', 401);
    }
    // 3. Issue JWT
    const token = jsonwebtoken_1.default.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET || 'secret', { expiresIn: '24h' });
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
exports.register = (0, catchAsync_1.catchAsync)(async (req, res) => {
    const { name, email, password, role } = req.body;
    const hashedPassword = await bcryptjs_1.default.hash(password, 12);
    const newUser = await prismaClient_1.default.user.create({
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
        const emailHtml = (0, authEmail_1.welcomeEmailTemplate)({
            name: newUser.name,
            email: newUser.email,
            role: newUser.role,
            loginUrl
        });
        await EmailService_1.default.sendEmail(newUser.email, `Welcome to Zenith Pharmacy - ${newUser.name}`, emailHtml, 'authEmail');
    }
    catch (emailError) {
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
