import { query } from '../config/database';
import { PaginationParams, PaginatedResult, getOffset } from '../utils/helpers';

export interface Submission {
  submission_id: string;
  user_id: string;
  exercise_id: string;
  source_code: string;
  programming_language: string;
  submission_date: Date;
  attempt_number: number;
  score: number | null;
  status: 'pending' | 'passed' | 'failed' | 'error';
  execution_time_ms: number | null;
  memory_usage_mb: number | null;
  passed_test_cases: number;
  total_test_cases: number;
  is_completed: boolean;
  execution_result: any | null;
  error_message: string | null;
  created_at: Date;
}

export class SubmissionRepository {
  async findAll(pagination: PaginationParams, filters?: {
    user_id?: string;
    exercise_id?: string;
    status?: string;
    programming_language?: string;
  }): Promise<PaginatedResult<Submission>> {
    const offset = getOffset(pagination.page, pagination.limit);
    let whereConditions: string[] = [];
    const params: any[] = [];
    let paramIndex = 1;

    if (filters?.user_id) {
      whereConditions.push(`s.user_id = $${paramIndex}`);
      params.push(filters.user_id);
      paramIndex++;
    }

    if (filters?.exercise_id) {
      whereConditions.push(`s.exercise_id = $${paramIndex}`);
      params.push(filters.exercise_id);
      paramIndex++;
    }

    if (filters?.status) {
      whereConditions.push(`s.status = $${paramIndex}`);
      params.push(filters.status);
      paramIndex++;
    }

    if (filters?.programming_language) {
      whereConditions.push(`s.programming_language = $${paramIndex}`);
      params.push(filters.programming_language);
      paramIndex++;
    }

    const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

    // Count total
    const countResult = await query(
      `SELECT COUNT(*) as total FROM student_submissions s ${whereClause}`,
      params
    );
    const total = parseInt(countResult.rows[0].total, 10);

    // Get data with JOINs
    params.push(pagination.limit, offset);
    const queryStr = `
      SELECT 
        s.*,
        u.username, u.full_name, u.email,
        e.title as exercise_title, e.difficulty as exercise_difficulty
      FROM student_submissions s
      LEFT JOIN users u ON s.user_id = u.user_id
      LEFT JOIN code_exercises e ON s.exercise_id = e.exercise_id
      ${whereClause} 
      ORDER BY s.submission_date DESC 
      LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
    `;

    const dataResult = await query(queryStr, params);

    return {
      data: dataResult.rows,
      pagination: {
        page: pagination.page,
        limit: pagination.limit,
        total,
        totalPages: Math.ceil(total / pagination.limit),
      },
    };
  }

  async findById(submissionId: string): Promise<Submission | null> {
    const result = await query(
      'SELECT * FROM student_submissions WHERE submission_id = $1',
      [submissionId]
    );
    return result.rows[0] || null;
  }

  async findByUserId(userId: string): Promise<Submission[]> {
    const result = await query(
      'SELECT * FROM student_submissions WHERE user_id = $1 ORDER BY submission_date DESC',
      [userId]
    );
    return result.rows;
  }

  async findByExerciseId(exerciseId: string): Promise<Submission[]> {
    const result = await query(
      'SELECT * FROM student_submissions WHERE exercise_id = $1 ORDER BY submission_date DESC',
      [exerciseId]
    );
    return result.rows;
  }

  async create(submissionData: {
    user_id: string;
    exercise_id: string;
    source_code: string;
    programming_language: string;
    attempt_number?: number;
    status?: string;
  }): Promise<Submission> {
    const result = await query(
      `INSERT INTO student_submissions (
        user_id, exercise_id, source_code, programming_language, attempt_number, status
      ) VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING *`,
      [
        submissionData.user_id,
        submissionData.exercise_id,
        submissionData.source_code,
        submissionData.programming_language,
        submissionData.attempt_number || 1,
        submissionData.status || 'pending',
      ]
    );
    return result.rows[0];
  }

  async update(submissionId: string, submissionData: {
    score?: number | null;
    status?: string;
    execution_time_ms?: number | null;
    memory_usage_mb?: number | null;
    passed_test_cases?: number;
    total_test_cases?: number;
    is_completed?: boolean;
    execution_result?: any | null;
    error_message?: string | null;
  }): Promise<Submission | null> {
    const fields: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;

    const allowedFields = [
      'score', 'status', 'execution_time_ms', 'memory_usage_mb',
      'passed_test_cases', 'total_test_cases', 'is_completed', 'execution_result', 'error_message'
    ];

    Object.entries(submissionData).forEach(([key, value]) => {
      if (allowedFields.includes(key) && value !== undefined) {
        if (key === 'execution_result') {
          fields.push(`${key} = $${paramIndex}::jsonb`);
          values.push(JSON.stringify(value));
        } else {
          fields.push(`${key} = $${paramIndex}`);
          values.push(value);
        }
        paramIndex++;
      }
    });

    if (fields.length === 0) {
      return this.findById(submissionId);
    }

    values.push(submissionId);
    const result = await query(
      `UPDATE student_submissions SET ${fields.join(', ')} WHERE submission_id = $${paramIndex} RETURNING *`,
      values
    );
    return result.rows[0] || null;
  }

  async delete(submissionId: string): Promise<void> {
    await query('DELETE FROM student_submissions WHERE submission_id = $1', [submissionId]);
  }

  async getCompletedExercisesCount(userId: string, courseId: string): Promise<number> {
    const result = await query(
      `SELECT COUNT(DISTINCT s.exercise_id) as count
       FROM student_submissions s
       INNER JOIN code_exercises e ON s.exercise_id = e.exercise_id
       INNER JOIN course_lessons l ON e.lesson_id = l.lesson_id
       WHERE s.user_id = $1 
         AND l.course_id = $2 
         AND s.status = 'passed'`,
      [userId, courseId]
    );
    return parseInt(result.rows[0].count || '0', 10);
  }
}

