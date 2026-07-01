import { Router } from 'express';
import { AIController } from '../controllers/ai.controller';
import { authenticate } from '../middleware/auth';
import { validate } from '../middleware/validator';
import { z } from 'zod';

const router = Router();
const aiController = new AIController();

// All routes require authentication
router.use(authenticate);

// Validation schemas
const chatSchema = z.object({
  body: z.object({
    messages: z.array(
      z.object({
        role: z.enum(['user', 'assistant', 'system']),
        content: z.string().min(1),
      })
    ).min(1),
    context: z.object({
      exerciseId: z.string().uuid().optional(),
      courseId: z.string().uuid().optional(),
      codeSnippet: z.string().optional(),
    }).optional(),
  }),
});

const codeReviewSchema = z.object({
  body: z.object({
    code: z.string().min(1),
    language: z.string().min(1),
    exercise_id: z.string().uuid().nullable().optional(),
    submission_status: z.string().nullable().optional(),
    error_message: z.string().nullable().optional(),
    test_case_results: z.array(z.any()).nullable().optional(),
  }),
});

// Routes
router.post('/chat', validate(chatSchema), aiController.chat);
router.post('/code-review', validate(codeReviewSchema), aiController.codeReview);

export default router;
