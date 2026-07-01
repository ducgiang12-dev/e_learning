import { Router } from 'express';
import { z } from 'zod';
import { authenticate } from '../../middleware/auth';
import * as lessonProgressController from '../../controllers/user/lesson-progress.controller';
import { validate } from '../../middleware/validator';

const router = Router();

// Validation schemas
const updateProgressSchema = z.object({
  params: z.object({
    courseId: z.string().uuid(),
    lessonId: z.string().uuid(),
  }),
  body: z.object({
    watchProgress: z.number().int().min(0).max(100),
  }),
});

const getProgressSchema = z.object({
  params: z.object({
    courseId: z.string().uuid(),
    lessonId: z.string().uuid(),
  }),
});

// IMPORTANT: This route MUST come BEFORE /:courseId/lessons/:lessonId/progress
// Otherwise Express will match "progress" as lessonId
router.get(
  '/:courseId/lessons/progress',
  authenticate,
  lessonProgressController.getAllLessonsProgress
);

router.post(
  '/:courseId/lessons/:lessonId/progress',
  authenticate,
  validate(updateProgressSchema),
  lessonProgressController.updateLessonProgress
);

router.get(
  '/:courseId/lessons/:lessonId/progress',
  authenticate,
  validate(getProgressSchema),
  lessonProgressController.getLessonProgress
);

export default router;
