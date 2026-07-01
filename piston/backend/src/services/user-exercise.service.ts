import { ExerciseRepository } from '../repositories/exercise.repository';
import { EnrollmentRepository, Enrollment } from '../repositories/enrollment.repository';
import { SubmissionRepository } from '../repositories/submission.repository';
import { Exercise } from '../types';
import { pool } from '../config/database';

export interface UserExercise extends Exercise {
  submission_status: 'pending' | 'passed' | 'failed';
  best_score: number | null;
  submission_count: number;
  course_name?: string;
  lesson_title?: string;
}

export class UserExerciseService {
  private exerciseRepository: ExerciseRepository;
  private enrollmentRepository: EnrollmentRepository;
  private submissionRepository: SubmissionRepository;

  constructor() {
    this.exerciseRepository = new ExerciseRepository();
    this.enrollmentRepository = new EnrollmentRepository();
    this.submissionRepository = new SubmissionRepository();
  }

  async getUserExercises(
    userId: string,
    filters?: {
      course_id?: string;
      status?: 'all' | 'pending' | 'passed' | 'failed';
      difficulty?: number;
    }
  ): Promise<UserExercise[]> {
    // Get all courses user is enrolled in
    const enrollments = await this.enrollmentRepository.findByUserId(userId);
    const enrolledCourseIds = enrollments.map((e: Enrollment) => e.course_id);

    if (enrolledCourseIds.length === 0) {
      return [];
    }

    // Build query with filters
    let query = `
      SELECT 
        e.*,
        c.course_name,
        l.title as lesson_title,
        CASE 
          WHEN EXISTS (
            SELECT 1 FROM student_submissions ss 
            WHERE ss.exercise_id = e.exercise_id 
            AND ss.user_id = $1 
            AND ss.status = 'passed'
          ) THEN 'passed'
          WHEN EXISTS (
            SELECT 1 FROM student_submissions ss 
            WHERE ss.exercise_id = e.exercise_id 
            AND ss.user_id = $1
          ) THEN 'failed'
          ELSE 'pending'
        END as submission_status,
        (
          SELECT MAX(score) 
          FROM student_submissions 
          WHERE exercise_id = e.exercise_id 
          AND user_id = $1
        ) as best_score,
        (
          SELECT COUNT(*) 
          FROM student_submissions 
          WHERE exercise_id = e.exercise_id 
          AND user_id = $1
        ) as submission_count
      FROM code_exercises e
      INNER JOIN programming_courses c ON e.course_id = c.course_id
      LEFT JOIN course_lessons l ON e.lesson_id = l.lesson_id
      WHERE e.course_id = ANY($2::uuid[])
        AND e.is_active = true
    `;

    const params: any[] = [userId, enrolledCourseIds];
    let paramIndex = 3;

    // Apply filters
    if (filters?.course_id) {
      query += ` AND e.course_id = $${paramIndex}`;
      params.push(filters.course_id);
      paramIndex++;
    }

    if (filters?.difficulty) {
      query += ` AND e.difficulty = $${paramIndex}`;
      params.push(filters.difficulty);
      paramIndex++;
    }

    query += ` ORDER BY e.order_index ASC, e.created_at DESC`;

    const result = await pool.query(query, params);
    let exercises = result.rows as UserExercise[];

    // Filter by status if specified
    if (filters?.status && filters.status !== 'all') {
      exercises = exercises.filter((ex) => {
        if (filters.status === 'pending') {
          return ex.submission_status === 'pending';
        } else if (filters.status === 'passed') {
          return ex.submission_status === 'passed';
        } else if (filters.status === 'failed') {
          return ex.submission_status === 'failed';
        }
        return true;
      });
    }

    return exercises;
  }

  async getUserExerciseWithStatus(
    userId: string,
    exerciseId: string
  ): Promise<UserExercise | null> {
    const exercises = await this.getUserExercises(userId);
    return exercises.find((e) => e.exercise_id === exerciseId) || null;
  }
}

