import { Request, Response, NextFunction } from 'express';
import { SubmissionService } from '../../services/submission.service';
import { getPaginationParams } from '../../utils/helpers';

export class AdminSubmissionController {
  private submissionService: SubmissionService;

  constructor() {
    this.submissionService = new SubmissionService();
  }

  getSubmissions = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const pagination = getPaginationParams(
        parseInt(req.query.page as string) || undefined,
        parseInt(req.query.limit as string) || undefined
      );
      const { user_id, exercise_id, status, programming_language } = req.query;

      const filters: any = {};
      if (user_id) filters.user_id = user_id as string;
      if (exercise_id) filters.exercise_id = exercise_id as string;
      if (status) filters.status = status as string;
      if (programming_language) filters.programming_language = programming_language as string;

      const result = await this.submissionService.getAllSubmissions(pagination, filters); // Note: getAllSubmissions in service calls findAll in repository, which we updated to include details
      res.json({
        success: true,
        data: result.data,
        pagination: result.pagination,
      });
    } catch (error) {
      next(error);
    }
  };

  getSubmissionById = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const submission = await this.submissionService.getSubmissionById(id);
      res.json({
        success: true,
        data: submission,
      });
    } catch (error) {
      next(error);
    }
  };

  updateSubmission = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const submission = await this.submissionService.updateSubmission(id, req.body);
      res.json({
        success: true,
        data: submission,
      });
    } catch (error) {
      next(error);
    }
  };

  deleteSubmission = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      await this.submissionService.deleteSubmission(id);
      res.json({
        success: true,
        message: 'Submission deleted successfully',
      });
    } catch (error) {
      next(error);
    }
  };
}












