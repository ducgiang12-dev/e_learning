import { Router } from 'express';
import { AdminUserController } from '../../controllers/admin/user.controller';
import { authenticate, requireAdmin } from '../../middleware/auth';
import { validate } from '../../middleware/validator';
import { z } from 'zod';

const router = Router();
const userController = new AdminUserController();

// All routes require admin authentication
router.use(authenticate);
router.use(requireAdmin);

// Custom validation for image URL (accepts full URL or relative path)
const imageUrlSchema = z.string().optional().refine((val) => {
  if (!val || val === '') return true; // Empty is allowed
  // Accept relative paths starting with /
  if (val.startsWith('/')) return true;
  // Accept full URLs
  try {
    new URL(val);
    return true;
  } catch {
    return false;
  }
}, {
  message: 'avatar_url must be a valid URL or relative path starting with /',
});

// Validation schemas
const createUserSchema = z.object({
  body: z.object({
    username: z.string().min(3).max(50),
    email: z.string().email(),
    password: z.string().min(6),
    full_name: z.string().optional(),
    role: z.enum(['admin', 'user']).optional(),
    phone_number: z.string().optional(),
    programming_level: z.enum(['beginner', 'intermediate', 'advanced']).optional(),
    date_of_birth: z.string().optional(),
    favorite_language: z.string().optional(),
    avatar_url: imageUrlSchema,
    bio: z.string().optional(),
    is_active: z.boolean().optional(),
  }),
});

const updateUserSchema = z.object({
  body: z.object({
    username: z.string().min(3).max(50).optional(),
    email: z.string().email().optional(),
    password: z.string().min(6).optional(),
    full_name: z.string().optional(),
    role: z.enum(['admin', 'user']).optional(),
    phone_number: z.string().optional(),
    programming_level: z.enum(['beginner', 'intermediate', 'advanced']).optional(),
    date_of_birth: z.string().optional(),
    favorite_language: z.string().optional(),
    avatar_url: imageUrlSchema,
    bio: z.string().optional(),
    is_active: z.boolean().optional(),
  }),
});

// Routes
router.get('/', userController.getUsers);
router.get('/:id', userController.getUserById);
router.post('/', validate(createUserSchema), userController.createUser);
router.put('/:id', validate(updateUserSchema), userController.updateUser);
router.delete('/:id', userController.deleteUser);

export default router;

