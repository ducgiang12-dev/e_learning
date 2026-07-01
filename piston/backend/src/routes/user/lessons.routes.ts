import { Router } from 'express';
import { UserCourseController } from '../../controllers/user/course.controller';
import { authenticate } from '../../middleware/auth';

const router = Router();
const courseController = new UserCourseController();

// All routes require authentication
router.use(authenticate);

// Routes
router.get('/:id', courseController.getLessonById);
router.get('/:lessonId/exercises', courseController.getLessonExercises);

export default router;
