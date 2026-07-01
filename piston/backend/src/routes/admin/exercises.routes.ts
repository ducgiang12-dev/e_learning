import { Router } from 'express';
import { AdminExerciseController } from '../../controllers/admin/exercise.controller';
import { authenticate, requireAdmin } from '../../middleware/auth';
import { validate } from '../../middleware/validator';
import { z } from 'zod';

const router = Router();
const exerciseController = new AdminExerciseController();

// All routes require admin authentication
router.use(authenticate);
router.use(requireAdmin);

// Validation schemas
const createExerciseSchema = z.object({
  body: z.object({
    lesson_id: z.string().uuid().optional(),
    course_id: z.string().uuid(),
    title: z.string().min(1).max(255),
    topic: z.string().optional(),
    problem_description: z.string().min(1),
    sample_code: z.string().optional(),
    sample_input: z.string().optional(),
    sample_output: z.string().optional(),
    expected_output: z.string().optional(),
    difficulty: z.number().int().min(1).max(5).optional(),
    max_score: z.number().positive().optional(),
    max_attempts: z.number().int().nonnegative().optional(),
    time_limit_minutes: z.number().int().positive().optional(),
    due_date: z.string().datetime().optional(),
    order_index: z.number().int().nonnegative().optional(),
  }),
});

const updateExerciseSchema = z.object({
  body: z.object({
    title: z.string().min(1).max(255).optional(),
    topic: z.string().optional(),
    problem_description: z.string().min(1).optional(),
    sample_code: z.string().optional(),
    sample_input: z.string().optional(),
    sample_output: z.string().optional(),
    expected_output: z.string().optional(),
    difficulty: z.number().int().min(1).max(5).optional(),
    max_score: z.number().positive().optional(),
    max_attempts: z.number().int().nonnegative().optional(),
    time_limit_minutes: z.number().int().positive().optional(),
    due_date: z.string().datetime().optional(),
    order_index: z.number().int().nonnegative().optional(),
    is_active: z.boolean().optional(),
  }),
});

const createTestCaseSchema = z.object({
  body: z.object({
    input_data: z.string(),
    expected_output: z.string(),
    is_hidden: z.boolean().optional(),
    points: z.number().nonnegative().optional(),
    description: z.string().optional(),
    order_index: z.number().int().nonnegative().optional(),
  }),
});

const updateTestCaseSchema = z.object({
  body: z.object({
    input_data: z.string().optional(),
    expected_output: z.string().optional(),
    is_hidden: z.boolean().optional(),
    points: z.number().nonnegative().optional(),
    description: z.string().optional(),
    order_index: z.number().int().nonnegative().optional(),
  }),
});

// Routes
router.get('/', exerciseController.getExercises);
router.get('/:id', exerciseController.getExerciseById);
router.post('/', validate(createExerciseSchema), exerciseController.createExercise);
router.put('/:id', validate(updateExerciseSchema), exerciseController.updateExercise);
router.delete('/:id', exerciseController.deleteExercise);

// Test Cases
router.post('/:exerciseId/testcases', validate(createTestCaseSchema), exerciseController.createTestCase);
router.put('/testcases/:id', validate(updateTestCaseSchema), exerciseController.updateTestCase);
router.delete('/testcases/:id', exerciseController.deleteTestCase);

export default router;
