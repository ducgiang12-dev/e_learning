import { Router } from 'express';
import authRoutes from './auth.routes';
import userProfileRoutes from './user.routes';
import userContentRoutes from './user/index';
import userExerciseRoutes from './user/exercises.routes';
import userLanguageRoutes from './user/languages.routes';
import userLessonRoutes from './user/lessons.routes'; // Added
import adminRoutes from './admin/index';
import notificationRoutes from './notifications.routes';
import aiRoutes from './ai.routes';
import uploadRoutes from './upload.routes';
import youtubeRoutes from './youtube.routes';
import chatRoutes from './chat.routes';

const router = Router();

router.use('/auth', authRoutes);
router.use('/users', userProfileRoutes);
router.use('/courses', userContentRoutes);
router.use('/exercises', userExerciseRoutes);
router.use('/languages', userLanguageRoutes);
router.use('/lessons', userLessonRoutes); // Added
console.log('[ROUTES] Mounting /admin routes...');
router.use('/admin', adminRoutes);
router.use('/notifications', notificationRoutes);
router.use('/ai', aiRoutes);
router.use('/upload', uploadRoutes);
router.use('/youtube', youtubeRoutes);
router.use('/chat', chatRoutes);

export default router;

