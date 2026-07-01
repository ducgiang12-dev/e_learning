import { query } from '../config/database';
import { PaginationParams, PaginatedResult, getOffset } from '../utils/helpers';

export interface TestCase {
  test_case_id: string;
  exercise_id: string;
  input_data: string;
  expected_output: string;
  is_hidden: boolean;
  points: number;
  description: string | null;
  order_index: number;
  created_at: Date;
}

export class TestCaseRepository {
  async findAll(pagination: PaginationParams, filters?: {
    exercise_id?: string;
    is_hidden?: boolean;
  }): Promise<PaginatedResult<TestCase>> {
    const offset = getOffset(pagination.page, pagination.limit);
    let whereConditions: string[] = [];
    const params: any[] = [];
    let paramIndex = 1;

    if (filters?.exercise_id) {
      whereConditions.push(`exercise_id = $${paramIndex}`);
      params.push(filters.exercise_id);
      paramIndex++;
    }

    if (filters?.is_hidden !== undefined) {
      whereConditions.push(`is_hidden = $${paramIndex}`);
      params.push(filters.is_hidden);
      paramIndex++;
    }

    const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

    // Count total
    const countResult = await query(
      `SELECT COUNT(*) as total FROM test_cases ${whereClause}`,
      params
    );
    const total = parseInt(countResult.rows[0].total, 10);

    // Get data
    params.push(pagination.limit, offset);
    const dataResult = await query(
      `SELECT * FROM test_cases ${whereClause} ORDER BY order_index ASC, created_at DESC LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`,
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

  async findById(testCaseId: string): Promise<TestCase | null> {
    const result = await query(
      'SELECT * FROM test_cases WHERE test_case_id = $1',
      [testCaseId]
    );
    return result.rows[0] || null;
  }

  async findByExerciseId(exerciseId: string): Promise<TestCase[]> {
    const result = await query(
      'SELECT * FROM test_cases WHERE exercise_id = $1 ORDER BY order_index ASC',
      [exerciseId]
    );
    return result.rows;
  }

  async create(testCaseData: {
    exercise_id: string;
    input_data: string;
    expected_output: string;
    is_hidden?: boolean;
    points?: number;
    description?: string | null;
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
        testCaseData.points || 0.0,
        testCaseData.description || null,
        testCaseData.order_index || 0,
      ]
    );
    return result.rows[0];
  }

  async update(testCaseId: string, testCaseData: {
    input_data?: string;
    expected_output?: string;
    is_hidden?: boolean;
    points?: number;
    description?: string | null;
    order_index?: number;
  }): Promise<TestCase | null> {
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
      return this.findById(testCaseId);
    }

    values.push(testCaseId);
    const result = await query(
      `UPDATE test_cases SET ${fields.join(', ')} WHERE test_case_id = $${paramIndex} RETURNING *`,
      values
    );
    return result.rows[0] || null;
  }

  async delete(testCaseId: string): Promise<void> {
    await query('DELETE FROM test_cases WHERE test_case_id = $1', [testCaseId]);
  }
}












