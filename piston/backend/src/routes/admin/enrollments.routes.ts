import { Router } from 'express';
import { AdminEnrollmentController } from '../../controllers/admin/enrollment.controller';
import { authenticate, requireAdmin } from '../../middleware/auth';
import { validate } from '../../middleware/validator';
import { z } from 'zod';

const router = Router();
const enrollmentController = new AdminEnrollmentController();

// All routes require admin authentication
router.use(authenticate);
router.use(requireAdmin);

// Validation schemas
const createEnrollmentSchema = z.object({
  body: z.object({
    user_id: z.string().uuid(),
    course_id: z.string().uuid(),
  }),
});

const updateEnrollmentSchema = z.object({
  body: z.object({
    status: z.enum(['active', 'completed', 'dropped']).optional(),
    progress: z.number().int().min(0).max(100).optional(),
    final_grade: z.number().min(0).max(10).nullable().optional(),
    completion_date: z.string().datetime().nullable().optional(),
  }),
});

// Routes
router.get('/', enrollmentController.getEnrollments);
router.get('/:id', enrollmentController.getEnrollmentById);
router.post('/', validate(createEnrollmentSchema), enrollmentController.createEnrollment);
router.put('/:id', validate(updateEnrollmentSchema), enrollmentController.updateEnrollment);
router.delete('/:id', enrollmentController.deleteEnrollment);

export default router;












