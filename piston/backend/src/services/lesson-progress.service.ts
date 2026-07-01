import { LessonProgressRepository } from '../repositories/lesson-progress.repository';
import { EnrollmentRepository } from '../repositories/enrollment.repository';
import { NotFoundError } from '../utils/errors';

export class LessonProgressService {
  private lessonProgressRepo: LessonProgressRepository;
  private enrollmentRepo: EnrollmentRepository;

  constructor() {
    this.lessonProgressRepo = new LessonProgressRepository();
    this.enrollmentRepo = new EnrollmentRepository();
  }

  async updateProgress(
    userId: string,
    lessonId: string,
    courseId: string,
    watchProgress: number
  ) {
    // Get enrollment
    const enrollment = await this.enrollmentRepo.findByUserAndCourse(userId, courseId);
    if (!enrollment) {
      throw new NotFoundError('Enrollment not found');
    }

    // Update lesson progress
    await this.lessonProgressRepo.createOrUpdate({
      userId,
      lessonId,
      enrollmentId: enrollment.enrollment_id,
      watchProgress,
    });

    // Calculate course progress
    const completedLessons = await this.lessonProgressRepo.getCompletedLessonsCount(userId, courseId);
    const totalLessons = await this.lessonProgressRepo.getTotalLessonsCount(courseId);

    const courseProgress = totalLessons > 0
      ? Math.round((completedLessons / totalLessons) * 100)
      : 0;

    // Update course enrollment progress
    await this.enrollmentRepo.updateProgress(enrollment.enrollment_id, courseProgress);

    return {
      lessonProgress: watchProgress,
      courseProgress,
      completedLessons,
      totalLessons,
    };
  }

  async getLessonProgress(userId: string, lessonId: string) {
    return await this.lessonProgressRepo.findByUserAndLesson(userId, lessonId);
  }

  async getUserCourseProgress(userId: string, courseId: string) {
    return await this.lessonProgressRepo.getUserProgressByCourse(userId, courseId);
  }

  async getAllLessonsProgress(userId: string, courseId: string) {
    return await this.lessonProgressRepo.getUserProgressByCourse(userId, courseId);
  }
}











