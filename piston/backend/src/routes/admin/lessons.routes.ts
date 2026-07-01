import { Router } from 'express';
import { AdminLessonController } from '../../controllers/admin/lesson.controller';
import { authenticate, requireAdmin } from '../../middleware/auth';
import { validate } from '../../middleware/validator';
import { z } from 'zod';

const router = Router();
const lessonController = new AdminLessonController();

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
const createLessonSchema = z.object({
  body: z.object({
    course_id: z.string().uuid(),
    title: z.string().min(1).max(255),
    description: z.string().optional(),
    video_url: z.string().min(1), // YouTube Video ID
    video_provider: z.enum(['youtube', 'local']).optional(),
    video_duration: z.number().int().positive(),
    thumbnail_url: imageUrlSchema,
    order_index: z.number().int().nonnegative(),
    is_preview: z.boolean().optional(),
  }),
});

const updateLessonSchema = z.object({
  body: z.object({
    title: z.string().min(1).max(255).optional(),
    description: z.string().optional(),
    video_url: z.string().min(1).optional(),
    video_provider: z.enum(['youtube', 'local']).optional(),
    video_duration: z.number().int().positive().optional(),
    thumbnail_url: imageUrlSchema,
    order_index: z.number().int().nonnegative().optional(),
    is_preview: z.boolean().optional(),
    is_active: z.boolean().optional(),
  }),
});

// Routes
router.get('/', lessonController.getLessons);
router.get('/:id', lessonController.getLessonById);
router.post('/', validate(createLessonSchema), lessonController.createLesson);
router.put('/:id', validate(updateLessonSchema), lessonController.updateLesson);
router.delete('/:id', lessonController.deleteLesson);

export default router;
