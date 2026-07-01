import { Request, Response, NextFunction } from 'express';
import { CourseService } from '../../services/course.service';
import { LessonService } from '../../services/lesson.service';
import { ExerciseService } from '../../services/exercise.service';
import { EnrollmentService } from '../../services/enrollment.service';
import { getPaginationParams } from '../../utils/helpers';

export class UserCourseController {
  private courseService: CourseService;
  private lessonService: LessonService;
  private exerciseService: ExerciseService;
  private enrollmentService: EnrollmentService;

  constructor() {
    this.courseService = new CourseService();
    this.lessonService = new LessonService();
    this.exerciseService = new ExerciseService();
    this.enrollmentService = new EnrollmentService();
  }

  getAllCourses = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const pagination = getPaginationParams(
        parseInt(req.query.page as string),
        parseInt(req.query.limit as string)
      );
      const filters = {
        programming_language: req.query.programming_language as string | undefined,
        difficulty_level: req.query.difficulty_level as string | undefined,
      };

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

      let enrollment = null;

      // Only check enrollment if user is logged in
      // Note: req.user might be present if the user is logged in, even on a public route if middleware handled it, 
      // but since we removed middleware for this route, we need to check if user token is passed manually or just assume guest.
      // Ideally, we should apply a "soft auth" middleware that populates req.user if token exists but doesn't reject if not.
      // But for now, let's safe guard against missing req.user.

      if (req.user && req.user.userId) {
        enrollment = await this.enrollmentService.getUserEnrollmentByCourseId(req.user.userId, id);
      }

      res.json({
        success: true,
        data: {
          ...course,
          isEnrolled: !!enrollment,
          enrollment: enrollment || null,
        },
      });
    } catch (error) {
      next(error);
    }
  };

  getCourseLessons = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { courseId } = req.params;
      const lessons = await this.lessonService.getLessonsByCourseId(courseId);

      res.json({
        success: true,
        data: lessons,
      });
    } catch (error) {
      next(error);
    }
  };

  getLessonById = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { lessonId } = req.params;
      const lesson = await this.lessonService.getLessonById(lessonId);

      // For public access scenarios
      if (lesson.is_preview) {
        // Should allow access
      } else {
        // Require authentication for non-preview lessons
        if (!req.user || !req.user.userId) {
          return res.status(401).json({
            success: false,
            error: {
              message: 'Vui lòng đăng nhập để xem bài học này',
            },
          });
        }

        const userId = req.user.userId;
        const enrollment = await this.enrollmentService.getUserEnrollmentByCourseId(userId, lesson.course_id);
        if (!enrollment) {
          return res.status(403).json({
            success: false,
            error: {
              message: 'Bạn cần đăng ký khóa học để xem bài học này',
            },
          });
        }
      }

      res.json({
        success: true,
        data: lesson,
      });
    } catch (error) {
      next(error);
    }
  };

  getLessonExercises = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { lessonId } = req.params;
      const exercises = await this.exerciseService.getExercisesByLessonId(lessonId);

      res.json({
        success: true,
        data: exercises,
      });
    } catch (error) {
      next(error);
    }
  };

  enrollInCourse = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.userId;
      const { courseId } = req.params;
      const enrollment = await this.enrollmentService.enrollInCourse(userId, courseId);

      res.status(201).json({
        success: true,
        data: enrollment,
      });
    } catch (error) {
      next(error);
    }
  };

  getMyEnrollments = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.userId;
      const enrollments = await this.enrollmentService.getUserEnrollments(userId);

      // Include course information
      const enrollmentsWithCourse = await Promise.all(
        enrollments.map(async (enrollment) => {
          const course = await this.courseService.getCourseById(enrollment.course_id);
          return {
            ...enrollment,
            course: {
              course_id: course.course_id,
              course_name: course.course_name,
              programming_language: course.programming_language,
              difficulty_level: course.difficulty_level,
            },
          };
        })
      );

      res.json({
        success: true,
        data: enrollmentsWithCourse,
      });
    } catch (error) {
      next(error);
    }
  };

  getCourseProgress = async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!req.user || !req.user.userId) {
        return res.status(401).json({
          success: false,
          error: {
            message: 'Unauthorized',
          },
        });
      }

      const { courseId } = req.params;
      const progress = await this.courseService.getCourseProgress(courseId, req.user.userId);

      res.json({
        success: true,
        data: progress,
      });
    } catch (error) {
      next(error);
    }
  };
}
