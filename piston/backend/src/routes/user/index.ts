import { Router } from 'express';
import courseRoutes from './courses.routes';
import lessonRoutes from './lessons.routes';
import lessonProgressRoutes from './lesson-progress.routes';
import exerciseRoutes from './exercises.routes';

const router = Router();

// Note: /courses prefix is already added in routes/index.ts
// Order matters: more specific routes first, then general routes
router.use('/', lessonProgressRoutes);
router.use('/lessons', lessonRoutes);
router.use('/', courseRoutes);

export default router;
