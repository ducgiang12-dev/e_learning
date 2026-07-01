import { LessonRepository } from '../repositories/lesson.repository';
import { CourseRepository } from '../repositories/course.repository';
import { NotFoundError } from '../utils/errors';
import { Lesson } from '../types';
import { PaginationParams, PaginatedResult } from '../utils/helpers';

export class LessonService {
  private lessonRepository: LessonRepository;
  private courseRepository: CourseRepository;

  constructor() {
    this.lessonRepository = new LessonRepository();
    this.courseRepository = new CourseRepository();
  }

  async getAllLessons(pagination: PaginationParams, filters?: {
    course_id?: string;
    is_active?: boolean;
  }): Promise<PaginatedResult<Lesson>> {
    return this.lessonRepository.findAll(pagination, filters);
  }

  async getLessonsByCourseId(courseId: string): Promise<Lesson[]> {
    const course = await this.courseRepository.findById(courseId);
    if (!course) {
      throw new NotFoundError('Course');
    }
    return this.lessonRepository.findByCourseId(courseId);
  }

  async getLessonById(lessonId: string): Promise<Lesson> {
    const lesson = await this.lessonRepository.findById(lessonId);
    if (!lesson) {
      throw new NotFoundError('Lesson');
    }
    return lesson;
  }

  async createLesson(lessonData: {
    course_id: string;
    title: string;
    description?: string;
    video_url: string;
    video_provider?: string;
    video_duration: number;
    thumbnail_url?: string;
    order_index: number;
    is_preview?: boolean;
    creator_id: string;
  }): Promise<Lesson> {
    // Verify course exists
    const course = await this.courseRepository.findById(lessonData.course_id);
    if (!course) {
      throw new NotFoundError('Course');
    }

    return this.lessonRepository.create(lessonData);
  }

  async updateLesson(lessonId: string, lessonData: Partial<Lesson>): Promise<Lesson> {
    const lesson = await this.lessonRepository.findById(lessonId);
    if (!lesson) {
      throw new NotFoundError('Lesson');
    }

    const updated = await this.lessonRepository.update(lessonId, lessonData);
    if (!updated) {
      throw new NotFoundError('Lesson');
    }
    return updated;
  }

  async deleteLesson(lessonId: string): Promise<void> {
    const lesson = await this.lessonRepository.findById(lessonId);
    if (!lesson) {
      throw new NotFoundError('Lesson');
    }
    await this.lessonRepository.delete(lessonId);
  }
}
