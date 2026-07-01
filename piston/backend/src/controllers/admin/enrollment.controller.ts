import { Request, Response, NextFunction } from 'express';
import { EnrollmentService } from '../../services/enrollment.service';
import { getPaginationParams } from '../../utils/helpers';

export class AdminEnrollmentController {
  private enrollmentService: EnrollmentService;

  constructor() {
    this.enrollmentService = new EnrollmentService();
  }

  getEnrollments = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const pagination = getPaginationParams(
        parseInt(req.query.page as string) || undefined,
        parseInt(req.query.limit as string) || undefined
      );
      const { user_id, course_id, status } = req.query;
      
      const filters: any = {};
      if (user_id) filters.user_id = user_id as string;
      if (course_id) filters.course_id = course_id as string;
      if (status) filters.status = status as string;

      const result = await this.enrollmentService.getAllEnrollments(pagination, filters);
      res.json({
        success: true,
        data: result.data,
        pagination: result.pagination,
      });
    } catch (error) {
      next(error);
    }
  };

  getEnrollmentById = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const enrollment = await this.enrollmentService.getEnrollmentById(id);
      res.json({
        success: true,
        data: enrollment,
      });
    } catch (error) {
      next(error);
    }
  };

  createEnrollment = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { user_id, course_id } = req.body;
      const enrollment = await this.enrollmentService.createEnrollment(user_id, course_id);
      res.status(201).json({
        success: true,
        data: enrollment,
      });
    } catch (error) {
      next(error);
    }
  };

  updateEnrollment = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const enrollmentData: any = { ...req.body };
      
      if (enrollmentData.completion_date) {
        enrollmentData.completion_date = new Date(enrollmentData.completion_date);
      }
      
      const enrollment = await this.enrollmentService.updateEnrollment(id, enrollmentData);
      res.json({
        success: true,
        data: enrollment,
      });
    } catch (error) {
      next(error);
    }
  };

  deleteEnrollment = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      await this.enrollmentService.deleteEnrollment(id);
      res.json({
        success: true,
        message: 'Enrollment deleted successfully',
      });
    } catch (error) {
      next(error);
    }
  };
}












