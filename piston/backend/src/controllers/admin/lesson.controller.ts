import { Request, Response, NextFunction } from 'express';
import { LessonService } from '../../services/lesson.service';
import { getPaginationParams } from '../../utils/helpers';

export class AdminLessonController {
  private lessonService: LessonService;

  constructor() {
    this.lessonService = new LessonService();
  }

  getLessons = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const pagination = getPaginationParams(
        parseInt(req.query.page as string) || undefined,
        parseInt(req.query.limit as string) || undefined
      );
      const { course_id, is_active } = req.query;
      
      const filters: any = {};
      if (course_id) filters.course_id = course_id as string;
      if (is_active !== undefined) filters.is_active = is_active === 'true';

      const result = await this.lessonService.getAllLessons(pagination, filters);
      res.json({
        success: true,
        data: result.data,
        pagination: result.pagination,
      });
    } catch (error) {
      next(error);
    }
  };

  getLessonById = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const lesson = await this.lessonService.getLessonById(id);
      res.json({
        success: true,
        data: lesson,
      });
    } catch (error) {
      next(error);
    }
  };

  createLesson = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const creatorId = req.user!.userId;
      const lesson = await this.lessonService.createLesson({
        ...req.body,
        creator_id: creatorId,
      });

      res.status(201).json({
        success: true,
        data: lesson,
      });
    } catch (error) {
      next(error);
    }
  };

  updateLesson = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const lesson = await this.lessonService.updateLesson(id, req.body);

      res.json({
        success: true,
        data: lesson,
      });
    } catch (error) {
      next(error);
    }
  };

  deleteLesson = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      await this.lessonService.deleteLesson(id);

      res.json({
        success: true,
        message: 'Lesson deleted successfully',
      });
    } catch (error) {
      next(error);
    }
  };
}
