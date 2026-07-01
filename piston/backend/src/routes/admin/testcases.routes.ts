import { Router } from 'express';
import { AdminTestCaseController } from '../../controllers/admin/testcase.controller';
import { authenticate, requireAdmin } from '../../middleware/auth';
import { validate } from '../../middleware/validator';
import { z } from 'zod';

const router = Router();
const testCaseController = new AdminTestCaseController();

// All routes require admin authentication
router.use(authenticate);
router.use(requireAdmin);

// Validation schemas
const createTestCaseSchema = z.object({
  body: z.object({
    exercise_id: z.string().uuid(),
    input_data: z.string().min(1),
    expected_output: z.string().min(1),
    is_hidden: z.boolean().optional(),
    points: z.number().nonnegative().optional(),
    description: z.string().nullable().optional(),
    order_index: z.number().int().nonnegative().optional(),
  }),
});

const updateTestCaseSchema = z.object({
  body: z.object({
    input_data: z.string().min(1).optional(),
    expected_output: z.string().min(1).optional(),
    is_hidden: z.boolean().optional(),
    points: z.number().nonnegative().optional(),
    description: z.string().nullable().optional(),
    order_index: z.number().int().nonnegative().optional(),
  }),
});

// Routes
router.get('/', testCaseController.getTestCases);
router.get('/:id', testCaseController.getTestCaseById);
router.post('/', validate(createTestCaseSchema), testCaseController.createTestCase);
router.put('/:id', validate(updateTestCaseSchema), testCaseController.updateTestCase);
router.delete('/:id', testCaseController.deleteTestCase);

export default router;












