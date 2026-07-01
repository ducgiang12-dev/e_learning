import { Request, Response, NextFunction } from 'express';
import { TestCaseService } from '../../services/testcase.service';
import { getPaginationParams } from '../../utils/helpers';

export class AdminTestCaseController {
  private testCaseService: TestCaseService;

  constructor() {
    this.testCaseService = new TestCaseService();
  }

  getTestCases = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const pagination = getPaginationParams(
        parseInt(req.query.page as string) || undefined,
        parseInt(req.query.limit as string) || undefined
      );
      const { exercise_id, is_hidden } = req.query;
      
      const filters: any = {};
      if (exercise_id) filters.exercise_id = exercise_id as string;
      if (is_hidden !== undefined) filters.is_hidden = is_hidden === 'true';

      const result = await this.testCaseService.getAllTestCases(pagination, filters);
      res.json({
        success: true,
        data: result.data,
        pagination: result.pagination,
      });
    } catch (error) {
      next(error);
    }
  };

  getTestCaseById = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const testCase = await this.testCaseService.getTestCaseById(id);
      res.json({
        success: true,
        data: testCase,
      });
    } catch (error) {
      next(error);
    }
  };

  createTestCase = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const testCase = await this.testCaseService.createTestCase(req.body);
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
      const testCase = await this.testCaseService.updateTestCase(id, req.body);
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
      await this.testCaseService.deleteTestCase(id);
      res.json({
        success: true,
        message: 'Test case deleted successfully',
      });
    } catch (error) {
      next(error);
    }
  };
}












