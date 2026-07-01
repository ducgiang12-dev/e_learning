import { Router } from 'express';
import { UserController } from '../controllers/user.controller';
import { authenticate } from '../middleware/auth';
import { validate } from '../middleware/validator';
import { z } from 'zod';
import { upload } from './upload.routes';

const router = Router();
const userController = new UserController();

// All routes require authentication
router.use(authenticate);

// Validation schema
const updateProfileSchema = z.object({
  body: z.object({
    full_name: z.string().optional(),
    phone_number: z.string().optional(),
    programming_level: z.enum(['beginner', 'intermediate', 'advanced']).optional(),
    date_of_birth: z.string().optional(),
    favorite_language: z.string().optional(),
    bio: z.string().optional(),
    avatar_url: z.string().optional(),
  }),
});

const changePasswordSchema = z.object({
  body: z.object({
    current_password: z.string().min(1, 'Mật khẩu hiện tại là bắt buộc'),
    new_password: z.string().min(6, 'Mật khẩu mới phải có ít nhất 6 ký tự'),
  }),
});

// Routes
router.get('/me', userController.getProfile);
router.get('/me/statistics', userController.getStatistics);
router.put('/me', validate(updateProfileSchema), userController.updateProfile);
router.post('/me/avatar', upload.single('image'), userController.updateAvatar);
router.put('/me/password', validate(changePasswordSchema), userController.changePassword);

export default router;
