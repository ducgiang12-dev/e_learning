import { CourseRepository } from '../repositories/course.repository';
import { NotFoundError } from '../utils/errors';
import { Course } from '../types';
import { PaginationParams, PaginatedResult } from '../utils/helpers';

import { LessonProgressRepository } from '../repositories/lesson-progress.repository';
import { SubmissionRepository } from '../repositories/submission.repository';
import { ExerciseRepository } from '../repositories/exercise.repository';

export class CourseService {
  private courseRepository: CourseRepository;
  private lessonProgressRepository: LessonProgressRepository;
  private submissionRepository: SubmissionRepository;
  private exerciseRepository: ExerciseRepository;

  constructor() {
    this.courseRepository = new CourseRepository();
    this.lessonProgressRepository = new LessonProgressRepository();
    this.submissionRepository = new SubmissionRepository();
    this.exerciseRepository = new ExerciseRepository();
  }

  async getAllCourses(pagination: PaginationParams, filters?: {
    programming_language?: string;
    difficulty_level?: string;
    is_active?: boolean;
  }): Promise<PaginatedResult<Course>> {
    const filterWithActive = filters?.is_active !== undefined
      ? { ...filters }
      : { ...filters, is_active: true };
    return this.courseRepository.findAll(pagination, filterWithActive);
  }

  async getCourseById(courseId: string): Promise<Course> {
    const course = await this.courseRepository.findById(courseId);
    if (!course) {
      throw new NotFoundError('Course');
    }
    return course;
  }

  async getCourseProgress(courseId: string, userId: string) {
    // Verify course exists
    await this.getCourseById(courseId);

    const [
      completedLessons,
      totalLessons,
      completedExercises,
      totalExercises
    ] = await Promise.all([
      this.lessonProgressRepository.getCompletedLessonsCount(userId, courseId),
      this.lessonProgressRepository.getTotalLessonsCount(courseId),
      this.submissionRepository.getCompletedExercisesCount(userId, courseId),
      this.exerciseRepository.getTotalExercisesCount(courseId)
    ]);

    const lessonPercent = totalLessons > 0
      ? Math.round((completedLessons / totalLessons) * 100)
      : 0;

    return {
      lesson_percent: lessonPercent,
      completed_lessons: completedLessons,
      total_lessons: totalLessons,
      exercises_completed: completedExercises,
      total_exercises: totalExercises
    };
  }

  async createCourse(courseData: {
    course_name: string;
    description?: string;
    programming_language: string;
    difficulty_level: string;
    duration?: number;
    max_students?: number;
    prerequisites?: string;
    learning_outcomes?: string;
    thumbnail_url?: string;
    creator_id: string;
  }): Promise<Course> {
    return this.courseRepository.create(courseData);
  }

  async updateCourse(courseId: string, courseData: Partial<Course>, userId: string): Promise<Course> {
    const course = await this.courseRepository.findById(courseId);
    if (!course) {
      throw new NotFoundError('Course');
    }

    // Check if user is creator or admin (admin check should be in middleware)
    return this.courseRepository.update(courseId, courseData) as Promise<Course>;
  }

  async deleteCourse(courseId: string): Promise<void> {
    const course = await this.courseRepository.findById(courseId);
    if (!course) {
      throw new NotFoundError('Course');
    }
    await this.courseRepository.delete(courseId);
  }
}
