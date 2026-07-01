import { query } from '../config/database';
import { Course } from '../types';
import { getOffset, PaginationParams, PaginatedResult } from '../utils/helpers';

export class CourseRepository {
  async findAll(pagination: PaginationParams, filters?: {
    programming_language?: string;
    difficulty_level?: string;
    is_active?: boolean;
  }): Promise<PaginatedResult<Course>> {
    const offset = getOffset(pagination.page, pagination.limit);
    let whereConditions: string[] = [];
    const params: any[] = [];
    let paramIndex = 1;

    if (filters?.programming_language) {
      whereConditions.push(`programming_language = $${paramIndex}`);
      params.push(filters.programming_language);
      paramIndex++;
    }

    if (filters?.difficulty_level) {
      whereConditions.push(`difficulty_level = $${paramIndex}`);
      params.push(filters.difficulty_level);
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
      `SELECT COUNT(*) as total FROM programming_courses ${whereClause}`,
      params
    );
    const total = parseInt(countResult.rows[0].total, 10);

    // Get data
    params.push(pagination.limit, offset);
    const dataResult = await query(
      `SELECT * FROM programming_courses ${whereClause} ORDER BY created_at DESC LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`,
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

  async findById(courseId: string): Promise<Course | null> {
    const result = await query(
      'SELECT * FROM programming_courses WHERE course_id = $1',
      [courseId]
    );
    return result.rows[0] || null;
  }

  async create(courseData: {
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
    const result = await query(
      `INSERT INTO programming_courses (
        course_name, description, programming_language, difficulty_level,
        duration, max_students, prerequisites, learning_outcomes,
        thumbnail_url, creator_id
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      RETURNING *`,
      [
        courseData.course_name,
        courseData.description || null,
        courseData.programming_language,
        courseData.difficulty_level,
        courseData.duration || null,
        courseData.max_students || null,
        courseData.prerequisites || null,
        courseData.learning_outcomes || null,
        courseData.thumbnail_url || null,
        courseData.creator_id,
      ]
    );
    return result.rows[0];
  }

  async update(courseId: string, courseData: Partial<Course>): Promise<Course | null> {
    const fields: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;

    const allowedFields = [
      'course_name', 'description', 'programming_language', 'difficulty_level',
      'duration', 'max_students', 'prerequisites', 'learning_outcomes',
      'thumbnail_url', 'is_active'
    ];

    Object.entries(courseData).forEach(([key, value]) => {
      if (allowedFields.includes(key) && value !== undefined) {
        fields.push(`${key} = $${paramIndex}`);
        values.push(value);
        paramIndex++;
      }
    });

    if (fields.length === 0) {
      return this.findById(courseId);
    }

    values.push(courseId);
    const result = await query(
      `UPDATE programming_courses SET ${fields.join(', ')}, updated_at = CURRENT_TIMESTAMP
       WHERE course_id = $${paramIndex}
       RETURNING *`,
      values
    );
    return result.rows[0] || null;
  }

  async delete(courseId: string): Promise<void> {
    await query('DELETE FROM programming_courses WHERE course_id = $1', [courseId]);
  }
}
