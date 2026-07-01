import { Router } from 'express';
import courseRoutes from './courses.routes';
import lessonRoutes from './lessons.routes';
import exerciseRoutes from './exercises.routes';
import dashboardRoutes from './dashboard.routes';
import userRoutes from './users.routes';
import enrollmentRoutes from './enrollments.routes';
import settingRoutes from './settings.routes';
import submissionRoutes from './submissions.routes';
import testCaseRoutes from './testcases.routes';

const router = Router();

console.log('[ROUTES] Loading Admin Routes...');

router.use((req, res, next) => {
    console.log(`[ADMIN] Request: ${req.method} ${req.url}`);
    next();
});

router.use('/dashboard', dashboardRoutes);
router.use('/courses', courseRoutes);
router.use('/lessons', lessonRoutes);
router.use('/exercises', exerciseRoutes);
router.use('/users', userRoutes);
router.use('/enrollments', enrollmentRoutes);
router.use('/settings', settingRoutes);
router.use('/submissions', submissionRoutes);
router.use('/testcases', testCaseRoutes);

export default router;
