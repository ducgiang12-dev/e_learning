import { Router } from 'express';
import { AdminDashboardController } from '../../controllers/admin/dashboard.controller';
import { authenticate, requireAdmin } from '../../middleware/auth';

const router = Router();
const dashboardController = new AdminDashboardController();

// All routes require admin authentication
router.use(authenticate);
router.use(requireAdmin);

// Routes
router.get('/stats', dashboardController.getStats);
router.get('/users-by-month', dashboardController.getUsersByMonth);
router.get('/exercises-by-course', dashboardController.getExercisesByCourse);
router.get('/courses-by-language', dashboardController.getCoursesByLanguage);
router.get('/exercises-by-difficulty', dashboardController.getExercisesByDifficulty);

export default router;



