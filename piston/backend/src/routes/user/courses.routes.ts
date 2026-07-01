import { Router } from 'express';
import { UserCourseController } from '../../controllers/user/course.controller';
import { authenticate, softAuth } from '../../middleware/auth';

const router = Router();
const courseController = new UserCourseController();

// Public Routes - No authentication required, but soft auth for user context
router.use('/', softAuth); // Apply soft auth to all routes in this router (or selectively)

router.get('/', courseController.getAllCourses);
router.get('/:id', courseController.getCourseById);
router.get('/:courseId/lessons', courseController.getCourseLessons);
router.get('/:courseId/lessons/:lessonId', courseController.getLessonById);

// Protected Routes - Authentication required
router.use(authenticate);

router.get('/me/enrollments', courseController.getMyEnrollments);
router.get('/:courseId/progress', courseController.getCourseProgress);
router.post('/:courseId/enroll', courseController.enrollInCourse);

export default router;
