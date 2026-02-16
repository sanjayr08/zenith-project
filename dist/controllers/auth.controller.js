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
    // 3. Issue JWT
    const token = jsonwebtoken_1.default.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET || 'secret', { expiresIn: '90d' });
    // 4. Send response
    res.status(200).json({
        status: 'success',
        accessToken: token,
        user: {
            id: user.id,
            email: user.email,
            name: user.name,
            role: user.role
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
            role: role || 'PHARMACIST'
        }
    });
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
