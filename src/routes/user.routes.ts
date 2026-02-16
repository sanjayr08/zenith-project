import { Router } from 'express';
import * as userController from '../controllers/user.controller';
import { protect } from '../middleware/jwt.middleware';
import { adminOnly } from '../middleware/rbac.middleware';

const router = Router();

// Protect all routes and restrict to ADMIN only
router.use(protect, adminOnly());

router.route('/')
    .get(userController.getAllUsers)
    .post(userController.createUser);

router.patch('/:id/status', userController.updateUserStatus);

export default router;
