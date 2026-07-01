import { Request, Response, NextFunction } from 'express';
import { ExerciseService } from '../../services/exercise.service';
import { getPaginationParams } from '../../utils/helpers';

export class AdminExerciseController {
  private exerciseService: ExerciseService;

  constructor() {
    this.exerciseService = new ExerciseService();
  }

  getExercises = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const pagination = getPaginationParams(
        parseInt(req.query.page as string) || undefined,
        parseInt(req.query.limit as string) || undefined
      );
      const { course_id, lesson_id, is_active } = req.query;
      
      const filters: any = {};
      if (course_id) filters.course_id = course_id as string;
      if (lesson_id) filters.lesson_id = lesson_id as string;
      if (is_active !== undefined) filters.is_active = is_active === 'true';

      const result = await this.exerciseService.getAllExercises(pagination, filters);
      res.json({
        success: true,
        data: result.data,
        pagination: result.pagination,
      });
    } catch (error) {
      next(error);
    }
  };

  getExerciseById = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const includeTestCases = req.query.include_test_cases === 'true';
      const exercise = await this.exerciseService.getExerciseById(id, includeTestCases);
      res.json({
        success: true,
        data: exercise,
      });
    } catch (error) {
      next(error);
    }
  };

  createExercise = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const creatorId = req.user!.userId;
      const exercise = await this.exerciseService.createExercise({
        ...req.body,
        creator_id: creatorId,
      });

      res.status(201).json({
        success: true,
        data: exercise,
      });
    } catch (error) {
      next(error);
    }
  };

  updateExercise = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const exercise = await this.exerciseService.updateExercise(id, req.body);

      res.json({
        success: true,
        data: exercise,
      });
    } catch (error) {
      next(error);
    }
  };

  deleteExercise = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      await this.exerciseService.deleteExercise(id);

      res.json({
        success: true,
        message: 'Exercise deleted successfully',
      });
    } catch (error) {
      next(error);
    }
  };

  // Test Cases
  createTestCase = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { exerciseId } = req.params;
      const testCase = await this.exerciseService.createTestCase({
        ...req.body,
        exercise_id: exerciseId,
      });

      res.status(201).json({
        success: true,
        data: testCase,
      });
    } catch (error) {
      next(error);
    }
  };

  updateTestCase = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const testCase = await this.exerciseService.updateTestCase(id, req.body);

      res.json({
        success: true,
        data: testCase,
      });
    } catch (error) {
      next(error);
    }
  };

  deleteTestCase = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      await this.exerciseService.deleteTestCase(id);

      res.json({
        success: true,
        message: 'Test case deleted successfully',
      });
    } catch (error) {
      next(error);
    }
  };
}
