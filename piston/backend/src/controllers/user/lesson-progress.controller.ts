import { Request, Response } from 'express';
import { LessonProgressService } from '../../services/lesson-progress.service';
import { AppError } from '../../utils/errors';

const lessonProgressService = new LessonProgressService();

export async function updateLessonProgress(req: Request, res: Response) {
  try {
    const userId = req.user!.userId;
    const { courseId, lessonId } = req.params;
    const { watchProgress } = req.body;

    if (watchProgress === undefined || watchProgress < 0 || watchProgress > 100) {
      throw new AppError('watchProgress must be between 0 and 100', 400);
    }

    const result = await lessonProgressService.updateProgress(
      userId,
      lessonId,
      courseId,
      Math.round(watchProgress)
    );

    res.json({
      success: true,
      data: result,
    });
  } catch (error: any) {
    throw error;
  }
}

export async function getLessonProgress(req: Request, res: Response) {
  try {
    const userId = req.user!.userId;
    const { lessonId } = req.params;

    const progress = await lessonProgressService.getLessonProgress(userId, lessonId);

    res.json({
      success: true,
      data: progress || {
        watchProgress: 0,
        isCompleted: false,
      },
    });
  } catch (error: any) {
    throw error;
  }
}

export async function getAllLessonsProgress(req: Request, res: Response) {
  try {
    console.log('[getAllLessonsProgress] Called with params:', req.params);
    const userId = req.user!.userId;
    const { courseId } = req.params;
    console.log('[getAllLessonsProgress] userId:', userId, 'courseId:', courseId);

    const progressList = await lessonProgressService.getAllLessonsProgress(userId, courseId);
    console.log('[getAllLessonsProgress] progressList from DB:', progressList);

    // Convert array to map: { lessonId: { is_completed, watch_progress } }
    const progressMap: Record<string, { is_completed: boolean; watch_progress: number }> = {};
    progressList.forEach((item: any) => {
      progressMap[item.lesson_id] = {
        is_completed: item.is_completed,
        watch_progress: item.watch_progress,
      };
    });

    console.log('[getAllLessonsProgress] Returning progressMap:', progressMap);
    res.json({
      success: true,
      data: progressMap,
    });
  } catch (error: any) {
    console.error('[getAllLessonsProgress] Error:', error);
    throw error;
  }
}
