import { Router } from 'express';
import { UserExerciseController } from '../../controllers/user/exercise.controller';
import { UserSubmissionController } from '../../controllers/user/submission.controller';
import { authenticate } from '../../middleware/auth';
import { validate } from '../../middleware/validator';
import { z } from 'zod';

console.log('[ROUTES] Initializing exercises.routes.ts');

const router = Router();
const exerciseController = new UserExerciseController();
const submissionController = new UserSubmissionController();

// All routes require authentication
router.use(authenticate);

// Validation schema
const submitCodeSchema = z.object({
  body: z.object({
    source_code: z.string().min(1, 'Source code is required').max(100 * 1024, 'Code exceeds maximum length'),
    programming_language: z.string().min(1, 'Programming language is required'),
  }),
});

// Routes
router.get('/', exerciseController.getMyExercises);
console.log('[ROUTES] Registered GET /exercises');

// IMPORTANT: must come BEFORE /:exerciseId to prevent 'submissions' matching as exerciseId param
router.get('/submissions/me', exerciseController.getAllMySubmissions);
console.log('[ROUTES] Registered GET /exercises/submissions/me');

router.get('/:exerciseId', exerciseController.getExerciseById);
console.log('[ROUTES] Registered GET /exercises/:exerciseId');

router.get('/:exerciseId/submissions', exerciseController.getMySubmissionsByExercise);
console.log('[ROUTES] Registered GET /exercises/:exerciseId/submissions');

router.post('/:exerciseId/submit', validate(submitCodeSchema), submissionController.submitCode);
console.log('[ROUTES] Registered POST /exercises/:exerciseId/submit');

console.log('[ROUTES] All exercise routes registered successfully');

export default router;
