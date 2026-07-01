import { Router } from 'express';
import { AdminSubmissionController } from '../../controllers/admin/submission.controller';
import { authenticate, requireAdmin } from '../../middleware/auth';
import { validate } from '../../middleware/validator';
import { z } from 'zod';

const router = Router();
const submissionController = new AdminSubmissionController();

// All routes require admin authentication
router.use(authenticate);
router.use(requireAdmin);

// Validation schemas
const updateSubmissionSchema = z.object({
  body: z.object({
    score: z.number().min(0).max(999.99).nullable().optional(),
    status: z.enum(['pending', 'passed', 'failed', 'error']).optional(),
    execution_time_ms: z.number().int().nonnegative().nullable().optional(),
    memory_usage_mb: z.number().nonnegative().nullable().optional(),
    passed_test_cases: z.number().int().nonnegative().optional(),
    total_test_cases: z.number().int().nonnegative().optional(),
    is_completed: z.boolean().optional(),
    execution_result: z.any().nullable().optional(),
    error_message: z.string().nullable().optional(),
  }),
});

// Routes
router.get('/', submissionController.getSubmissions);
router.get('/:id', submissionController.getSubmissionById);
router.put('/:id', validate(updateSubmissionSchema), submissionController.updateSubmission);
router.delete('/:id', submissionController.deleteSubmission);

export default router;

