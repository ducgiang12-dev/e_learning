import { query } from '../config/database';
import { Exercise, TestCase } from '../types';
import { PaginationParams, PaginatedResult, getOffset } from '../utils/helpers';

export class ExerciseRepository {
  async findAll(pagination: PaginationParams, filters?: {
    course_id?: string;
    lesson_id?: string;
    is_active?: boolean;
  }): Promise<PaginatedResult<Exercise>> {
    const offset = getOffset(pagination.page, pagination.limit);
    let whereConditions: string[] = [];
    const params: any[] = [];
    let paramIndex = 1;

    if (filters?.course_id) {
      whereConditions.push(`course_id = $${paramIndex}`);
      params.push(filters.course_id);
      paramIndex++;
    }

    if (filters?.lesson_id) {
      whereConditions.push(`lesson_id = $${paramIndex}`);
      params.push(filters.lesson_id);
      paramIndex++;
    }

    if (filters?.is_active !== undefined) {
      whereConditions.push(`is_active = $${paramIndex}`);
      params.push(filters.is_active);
      paramIndex++;
    }

    const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

    // Count total
    const countResult = await query(
      `SELECT COUNT(*) as total FROM code_exercises ${whereClause}`,
      params
    );
    const total = parseInt(countResult.rows[0].total, 10);

    // Get data
    params.push(pagination.limit, offset);
    const dataResult = await query(
      `SELECT * FROM code_exercises ${whereClause} ORDER BY order_index ASC, created_at DESC LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`,
      params
    );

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

  async findByLessonId(lessonId: string): Promise<Exercise[]> {
    const result = await query(
      'SELECT * FROM code_exercises WHERE lesson_id = $1 AND is_active = true ORDER BY order_index ASC',
      [lessonId]
    );
    return result.rows;
  }

  async findByCourseId(courseId: string): Promise<Exercise[]> {
    const result = await query(
      'SELECT * FROM code_exercises WHERE course_id = $1 AND is_active = true ORDER BY order_index ASC',
      [courseId]
    );
    return result.rows;
  }

  async findById(exerciseId: string): Promise<Exercise | null> {
    const result = await query(
      'SELECT * FROM code_exercises WHERE exercise_id = $1',
      [exerciseId]
    );
    return result.rows[0] || null;
  }

  async create(exerciseData: {
    lesson_id?: string;
    course_id: string;
    title: string;
    topic?: string;
    problem_description: string;
    sample_code?: string;
    sample_input?: string;
    sample_output?: string;
    expected_output?: string;
    difficulty?: number;
    max_score?: number;
    max_attempts?: number;
    time_limit_minutes?: number;
    due_date?: Date;
    order_index?: number;
    creator_id: string;
  }): Promise<Exercise> {
    const result = await query(
      `INSERT INTO code_exercises (
        lesson_id, course_id, title, topic, problem_description,
        sample_code, sample_input, sample_output, expected_output,
        difficulty, max_score, max_attempts, time_limit_minutes,
        due_date, order_index, creator_id
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)
      RETURNING *`,
      [
        exerciseData.lesson_id || null,
        exerciseData.course_id,
        exerciseData.title,
        exerciseData.topic || null,
        exerciseData.problem_description,
        exerciseData.sample_code || null,
        exerciseData.sample_input || null,
        exerciseData.sample_output || null,
        exerciseData.expected_output || null,
        exerciseData.difficulty || null,
        exerciseData.max_score || 10.0,
        // Allow 0 for max_attempts (0 = unlimited), use !== undefined check instead of || operator
        exerciseData.max_attempts !== undefined && exerciseData.max_attempts !== null ? exerciseData.max_attempts : 5,
        exerciseData.time_limit_minutes || null,
        exerciseData.due_date || null,
        exerciseData.order_index || 0,
        exerciseData.creator_id,
      ]
    );
    return result.rows[0];
  }

  async update(exerciseId: string, exerciseData: Partial<Exercise>): Promise<Exercise | null> {
    const fields: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;

    const allowedFields = [
      'lesson_id', 'title', 'topic', 'problem_description', 'sample_code', 'sample_input',
      'sample_output', 'expected_output', 'difficulty', 'max_score',
      'max_attempts', 'time_limit_minutes', 'due_date', 'order_index', 'is_active'
    ];

    Object.entries(exerciseData).forEach(([key, value]) => {
      if (allowedFields.includes(key) && value !== undefined) {
        fields.push(`${key} = $${paramIndex}`);
        values.push(value);
        paramIndex++;
      }
    });

    if (fields.length === 0) {
      return this.findById(exerciseId);
    }

    values.push(exerciseId);
    const result = await query(
      `UPDATE code_exercises SET ${fields.join(', ')}, updated_at = CURRENT_TIMESTAMP
       WHERE exercise_id = $${paramIndex}
       RETURNING *`,
      values
    );
    return result.rows[0] || null;
  }

  async delete(exerciseId: string): Promise<void> {
    await query('DELETE FROM code_exercises WHERE exercise_id = $1', [exerciseId]);
  }

  // Test Cases
  async findTestCasesByExerciseId(exerciseId: string): Promise<TestCase[]> {
    const result = await query(
      'SELECT * FROM test_cases WHERE exercise_id = $1 ORDER BY order_index ASC',
      [exerciseId]
    );
    return result.rows;
  }

  async createTestCase(testCaseData: {
    exercise_id: string;
    input_data: string;
    expected_output: string;
    is_hidden?: boolean;
    points?: number;
    description?: string;
    order_index?: number;
  }): Promise<TestCase> {
    const result = await query(
      `INSERT INTO test_cases (
        exercise_id, input_data, expected_output, is_hidden, points, description, order_index
      ) VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING *`,
      [
        testCaseData.exercise_id,
        testCaseData.input_data,
        testCaseData.expected_output,
        testCaseData.is_hidden || false,
        testCaseData.points || 0,
        testCaseData.description || null,
        testCaseData.order_index || 0,
      ]
    );
    return result.rows[0];
  }

  async updateTestCase(testCaseId: string, testCaseData: Partial<TestCase>): Promise<TestCase | null> {
    const fields: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;

    const allowedFields = ['input_data', 'expected_output', 'is_hidden', 'points', 'description', 'order_index'];

    Object.entries(testCaseData).forEach(([key, value]) => {
      if (allowedFields.includes(key) && value !== undefined) {
        fields.push(`${key} = $${paramIndex}`);
        values.push(value);
        paramIndex++;
      }
    });

    if (fields.length === 0) {
      return null;
    }

    values.push(testCaseId);
    const result = await query(
      `UPDATE test_cases SET ${fields.join(', ')} WHERE test_case_id = $${paramIndex} RETURNING *`,
      values
    );
    return result.rows[0] || null;
  }

  async deleteTestCase(testCaseId: string): Promise<void> {
    await query('DELETE FROM test_cases WHERE test_case_id = $1', [testCaseId]);
  }

  async getTotalExercisesCount(courseId: string): Promise<number> {
    const result = await query(
      `SELECT COUNT(*) as count 
       FROM code_exercises 
       WHERE course_id = $1 AND is_active = TRUE`,
      [courseId]
    );
    return parseInt(result.rows[0].count || '0', 10);
  }
}
