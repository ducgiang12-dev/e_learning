import { Request, Response, NextFunction } from 'express';
import { UserExerciseService } from '../../services/user-exercise.service';
import { ExerciseService } from '../../services/exercise.service';
import { SubmissionService } from '../../services/submission.service';
import { EnrollmentService } from '../../services/enrollment.service';
import { NotFoundError } from '../../utils/errors';

export class UserExerciseController {
  private userExerciseService: UserExerciseService;
  private exerciseService: ExerciseService;
  private submissionService: SubmissionService;
  private enrollmentService: EnrollmentService;

  constructor() {
    this.userExerciseService = new UserExerciseService();
    this.exerciseService = new ExerciseService();
    this.submissionService = new SubmissionService();
    this.enrollmentService = new EnrollmentService();
  }

  getMyExercises = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.userId;
      const course_id = req.query.course_id as string | undefined;
      const status = (req.query.status as 'all' | 'pending' | 'passed' | 'failed') || 'all';
      const difficulty = req.query.difficulty ? parseInt(req.query.difficulty as string) : undefined;

      const exercises = await this.userExerciseService.getUserExercises(userId, {
        course_id,
        status,
        difficulty,
      });

      res.json({
        success: true,
        data: exercises,
      });
    } catch (error) {
      next(error);
    }
  };

  getExerciseById = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { exerciseId } = req.params;
      const userId = req.user!.userId;

      const exercise = await this.exerciseService.getExerciseById(exerciseId);

      // Check if user is enrolled in the course
      const enrollment = await this.enrollmentService.getUserEnrollmentByCourseId(
        userId,
        exercise.course_id
      );

      if (!enrollment) {
        return res.status(403).json({
          success: false,
          error: {
            message: 'Bạn cần đăng ký khóa học để xem bài tập này',
          },
        });
      }

      // Get exercise with submission status
      const exerciseWithStatus = await this.userExerciseService.getUserExerciseWithStatus(
        userId,
        exerciseId
      );

      res.json({
        success: true,
        data: exerciseWithStatus || exercise,
      });
    } catch (error) {
      next(error);
    }
  };

  getMySubmissionsByExercise = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { exerciseId } = req.params;
      const userId = req.user!.userId;

      // Verify exercise exists and user has access
      const exercise = await this.exerciseService.getExerciseById(exerciseId);
      const enrollment = await this.enrollmentService.getUserEnrollmentByCourseId(
        userId,
        exercise.course_id
      );

      if (!enrollment) {
        return res.status(403).json({
          success: false,
          error: {
            message: 'Bạn cần đăng ký khóa học để xem bài tập này',
          },
        });
      }

      // Get user's submissions for this exercise
      const allSubmissions = await this.submissionService.getSubmissionsByUserId(userId);
      const exerciseSubmissions = allSubmissions.filter((s) => s.exercise_id === exerciseId);

      res.json({
        success: true,
        data: exerciseSubmissions,
      });
    } catch (error) {
      next(error);
    }
  };

  getAllMySubmissions = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.userId;
      const submissions = await this.submissionService.getSubmissionsByUserId(userId);

      res.json({
        success: true,
        data: submissions,
      });
    } catch (error) {
      next(error);
    }
  };
}











