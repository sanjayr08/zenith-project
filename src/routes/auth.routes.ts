import { Router } from 'express';
import * as authController from '../controllers/auth.controller';

const router = Router();

router.post('/login', authController.login);
// Register endpoint removed - only ADMIN can create users via /api/users
// router.post('/register', authController.register);

export default router;
