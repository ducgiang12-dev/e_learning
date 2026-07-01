import { Request, Response, NextFunction } from 'express';
import { CourseService } from '../../services/course.service';
import { getPaginationParams } from '../../utils/helpers';

export class AdminCourseController {
  private courseService: CourseService;

  constructor() {
    this.courseService = new CourseService();
  }

  getCourses = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const pagination = getPaginationParams(
        parseInt(req.query.page as string) || undefined,
        parseInt(req.query.limit as string) || undefined
      );
      const { programming_language, difficulty_level, is_active } = req.query;
      
      const filters: any = {};
      if (programming_language) filters.programming_language = programming_language as string;
      if (difficulty_level) filters.difficulty_level = difficulty_level as string;
      if (is_active !== undefined) filters.is_active = is_active === 'true';

      const result = await this.courseService.getAllCourses(pagination, filters);
      res.json({
        success: true,
        data: result.data,
        pagination: result.pagination,
      });
    } catch (error) {
      next(error);
    }
  };

  getCourseById = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const course = await this.courseService.getCourseById(id);
      res.json({
        success: true,
        data: course,
      });
    } catch (error) {
      next(error);
    }
  };

  createCourse = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const creatorId = req.user!.userId;
      const course = await this.courseService.createCourse({
        ...req.body,
        creator_id: creatorId,
      });

      res.status(201).json({
        success: true,
        data: course,
      });
    } catch (error) {
      next(error);
    }
  };

  updateCourse = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const userId = req.user!.userId;
      const course = await this.courseService.updateCourse(id, req.body, userId);

      res.json({
        success: true,
        data: course,
      });
    } catch (error) {
      next(error);
    }
  };

  deleteCourse = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      await this.courseService.deleteCourse(id);

      res.json({
        success: true,
        message: 'Course deleted successfully',
      });
    } catch (error) {
      next(error);
    }
  };
}
