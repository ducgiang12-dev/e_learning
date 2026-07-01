import { Router } from 'express';
import { AdminCourseController } from '../../controllers/admin/course.controller';
import { authenticate, requireAdmin } from '../../middleware/auth';
import { validate } from '../../middleware/validator';
import { z } from 'zod';

const router = Router();
const courseController = new AdminCourseController();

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
  message: 'thumbnail_url must be a valid URL or relative path starting with /',
});

// Validation schemas
const createCourseSchema = z.object({
  body: z.object({
    course_name: z.string().min(1).max(255),
    description: z.string().optional(),
    programming_language: z.string().min(1),
    difficulty_level: z.enum(['basic', 'intermediate', 'advanced']),
    duration: z.number().int().positive().optional(),
    max_students: z.number().int().positive().optional(),
    prerequisites: z.string().optional(),
    learning_outcomes: z.string().optional(),
    thumbnail_url: imageUrlSchema,
  }),
});

const updateCourseSchema = z.object({
  body: z.object({
    course_name: z.string().min(1).max(255).optional(),
    description: z.string().optional(),
    programming_language: z.string().min(1).optional(),
    difficulty_level: z.enum(['basic', 'intermediate', 'advanced']).optional(),
    duration: z.number().int().positive().optional(),
    max_students: z.number().int().positive().optional(),
    prerequisites: z.string().optional(),
    learning_outcomes: z.string().optional(),
    thumbnail_url: imageUrlSchema,
    is_active: z.boolean().optional(),
  }),
});

// Routes
router.get('/', courseController.getCourses);
router.get('/:id', courseController.getCourseById);
router.post('/', validate(createCourseSchema), courseController.createCourse);
router.put('/:id', validate(updateCourseSchema), courseController.updateCourse);
router.delete('/:id', courseController.deleteCourse);

export default router;
