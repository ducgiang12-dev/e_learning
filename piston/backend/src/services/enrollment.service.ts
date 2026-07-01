import { EnrollmentRepository, Enrollment } from '../repositories/enrollment.repository';
import { CourseRepository } from '../repositories/course.repository';
import { UserRepository } from '../repositories/user.repository';
import { NotFoundError, ValidationError } from '../utils/errors';
import { PaginationParams, PaginatedResult } from '../utils/helpers';

export class EnrollmentService {
  private enrollmentRepository: EnrollmentRepository;
  private courseRepository: CourseRepository;
  private userRepository: UserRepository;

  constructor() {
    this.enrollmentRepository = new EnrollmentRepository();
    this.courseRepository = new CourseRepository();
    this.userRepository = new UserRepository();
  }

  async getAllEnrollments(pagination: PaginationParams, filters?: {
    user_id?: string;
    course_id?: string;
    status?: string;
  }): Promise<PaginatedResult<Enrollment>> {
    return this.enrollmentRepository.findAll(pagination, filters);
  }

  async getEnrollmentById(enrollmentId: string): Promise<Enrollment> {
    const enrollment = await this.enrollmentRepository.findById(enrollmentId);
    if (!enrollment) {
      throw new NotFoundError('Enrollment');
    }
    return enrollment;
  }

  async createEnrollment(userId: string, courseId: string): Promise<Enrollment> {
    // Check if user exists
    const user = await this.userRepository.findById(userId);
    if (!user) {
      throw new NotFoundError('User');
    }

    // Check if course exists
    const course = await this.courseRepository.findById(courseId);
    if (!course) {
      throw new NotFoundError('Course');
    }

    if (!course.is_active) {
      throw new ValidationError('Course is not active');
    }

    // Check if already enrolled
    const existing = await this.enrollmentRepository.findByUserAndCourse(userId, courseId);
    if (existing) {
      throw new ValidationError('User already enrolled in this course');
    }

    return this.enrollmentRepository.create(userId, courseId);
  }

  async updateEnrollment(enrollmentId: string, enrollmentData: {
    status?: 'active' | 'completed' | 'dropped';
    progress?: number;
    final_grade?: number | null;
    completion_date?: Date | null;
  }): Promise<Enrollment> {
    const enrollment = await this.enrollmentRepository.findById(enrollmentId);
    if (!enrollment) {
      throw new NotFoundError('Enrollment');
    }

    const updated = await this.enrollmentRepository.update(enrollmentId, enrollmentData);
    if (!updated) {
      throw new NotFoundError('Enrollment');
    }
    return updated;
  }

  async deleteEnrollment(enrollmentId: string): Promise<void> {
    const enrollment = await this.enrollmentRepository.findById(enrollmentId);
    if (!enrollment) {
      throw new NotFoundError('Enrollment');
    }
    await this.enrollmentRepository.delete(enrollmentId);
  }

  async getUserEnrollments(userId: string): Promise<Enrollment[]> {
    return this.enrollmentRepository.findByUserId(userId);
  }

  async enrollInCourse(userId: string, courseId: string): Promise<Enrollment> {
    // Check if course exists
    const course = await this.courseRepository.findById(courseId);
    if (!course) {
      throw new NotFoundError('Course');
    }

    if (!course.is_active) {
      throw new ValidationError('Course is not active');
    }

    // Check if already enrolled
    const existing = await this.enrollmentRepository.findByUserAndCourse(userId, courseId);
    if (existing) {
      throw new ValidationError('Already enrolled in this course');
    }

    return this.enrollmentRepository.create(userId, courseId);
  }

  async getEnrollment(userId: string, courseId: string): Promise<Enrollment | null> {
    return this.enrollmentRepository.findByUserAndCourse(userId, courseId);
  }

  async getUserEnrollmentByCourseId(userId: string, courseId: string): Promise<Enrollment | null> {
    return this.enrollmentRepository.findByUserAndCourse(userId, courseId);
  }

  async updateProgress(userId: string, courseId: string, progress: number): Promise<Enrollment> {
    const enrollment = await this.enrollmentRepository.findByUserAndCourse(userId, courseId);
    if (!enrollment) {
      throw new NotFoundError('Enrollment');
    }

    const updated = await this.enrollmentRepository.updateProgress(enrollment.enrollment_id, progress);
    if (!updated) {
      throw new NotFoundError('Enrollment');
    }
    return updated;
  }
}
