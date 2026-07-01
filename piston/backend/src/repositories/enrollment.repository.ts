import { query } from '../config/database';
import { PaginationParams, PaginatedResult, getOffset } from '../utils/helpers';

export interface Enrollment {
  enrollment_id: string;
  user_id: string;
  course_id: string;
  enrollment_date: Date;
  completion_date: Date | null;
  status: 'active' | 'completed' | 'dropped';
  final_grade: number | null;
  progress: number;
}

export class EnrollmentRepository {
  async findAll(pagination: PaginationParams, filters?: {
    user_id?: string;
    course_id?: string;
    status?: string;
  }): Promise<PaginatedResult<Enrollment>> {
    const offset = getOffset(pagination.page, pagination.limit);
    let whereConditions: string[] = [];
    const params: any[] = [];
    let paramIndex = 1;

    if (filters?.user_id) {
      whereConditions.push(`user_id = $${paramIndex}`);
      params.push(filters.user_id);
      paramIndex++;
    }

    if (filters?.course_id) {
      whereConditions.push(`course_id = $${paramIndex}`);
      params.push(filters.course_id);
      paramIndex++;
    }

    if (filters?.status) {
      whereConditions.push(`status = $${paramIndex}`);
      params.push(filters.status);
      paramIndex++;
    }

    const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

    // Count total
    const countResult = await query(
      `SELECT COUNT(*) as total FROM course_enrollments ${whereClause}`,
      params
    );
    const total = parseInt(countResult.rows[0].total, 10);

    // Get data
    params.push(pagination.limit, offset);
    const dataResult = await query(
      `SELECT * FROM course_enrollments ${whereClause} ORDER BY enrollment_date DESC LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`,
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

  async findById(enrollmentId: string): Promise<Enrollment | null> {
    const result = await query(
      'SELECT * FROM course_enrollments WHERE enrollment_id = $1',
      [enrollmentId]
    );
    return result.rows[0] || null;
  }

  async findByUserId(userId: string): Promise<Enrollment[]> {
    const result = await query(
      'SELECT * FROM course_enrollments WHERE user_id = $1 ORDER BY enrollment_date DESC',
      [userId]
    );
    return result.rows;
  }

  async findByCourseId(courseId: string): Promise<Enrollment[]> {
    const result = await query(
      'SELECT * FROM course_enrollments WHERE course_id = $1 ORDER BY enrollment_date DESC',
      [courseId]
    );
    return result.rows;
  }

  async findByUserAndCourse(userId: string, courseId: string): Promise<Enrollment | null> {
    const result = await query(
      'SELECT * FROM course_enrollments WHERE user_id = $1 AND course_id = $2',
      [userId, courseId]
    );
    return result.rows[0] || null;
  }

  async create(userId: string, courseId: string): Promise<Enrollment> {
    const result = await query(
      `INSERT INTO course_enrollments (user_id, course_id, status)
       VALUES ($1, $2, 'active')
       RETURNING *`,
      [userId, courseId]
    );
    return result.rows[0];
  }

  async updateProgress(enrollmentId: string, progress: number): Promise<Enrollment | null> {
    const result = await query(
      'UPDATE course_enrollments SET progress = $1 WHERE enrollment_id = $2 RETURNING *',
      [progress, enrollmentId]
    );
    return result.rows[0] || null;
  }

  async updateStatus(enrollmentId: string, status: 'active' | 'completed' | 'dropped'): Promise<Enrollment | null> {
    const updateFields: string[] = ['status = $1'];
    const values: any[] = [status];
    
    if (status === 'completed') {
      updateFields.push('completion_date = CURRENT_TIMESTAMP');
    }

    values.push(enrollmentId);
    const result = await query(
      `UPDATE course_enrollments SET ${updateFields.join(', ')} WHERE enrollment_id = $2 RETURNING *`,
      values
    );
    return result.rows[0] || null;
  }

  async update(enrollmentId: string, enrollmentData: {
    status?: 'active' | 'completed' | 'dropped';
    progress?: number;
    final_grade?: number | null;
    completion_date?: Date | null;
  }): Promise<Enrollment | null> {
    const fields: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;

    const allowedFields = ['status', 'progress', 'final_grade'];

    Object.entries(enrollmentData).forEach(([key, value]) => {
      if (allowedFields.includes(key) && value !== undefined) {
        fields.push(`${key} = $${paramIndex}`);
        values.push(value);
        paramIndex++;
      }
    });

    // Handle completion_date separately
    if (enrollmentData.completion_date !== undefined) {
      if (enrollmentData.completion_date === null) {
        fields.push('completion_date = NULL');
      } else {
        fields.push(`completion_date = $${paramIndex}`);
        values.push(enrollmentData.completion_date);
        paramIndex++;
      }
    } else if (enrollmentData.status === 'completed') {
      // Auto-set completion_date if status is completed and completion_date is not provided
      fields.push('completion_date = CURRENT_TIMESTAMP');
    }

    if (fields.length === 0) {
      return this.findById(enrollmentId);
    }

    values.push(enrollmentId);
    const result = await query(
      `UPDATE course_enrollments SET ${fields.join(', ')} WHERE enrollment_id = $${paramIndex} RETURNING *`,
      values
    );
    return result.rows[0] || null;
  }

  async delete(enrollmentId: string): Promise<void> {
    await query('DELETE FROM course_enrollments WHERE enrollment_id = $1', [enrollmentId]);
  }
}
