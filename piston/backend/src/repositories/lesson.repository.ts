import { query } from '../config/database';
import { Lesson } from '../types';
import { PaginationParams, PaginatedResult, getOffset } from '../utils/helpers';

export class LessonRepository {
  async findAll(pagination: PaginationParams, filters?: {
    course_id?: string;
    is_active?: boolean;
  }): Promise<PaginatedResult<Lesson>> {
    const offset = getOffset(pagination.page, pagination.limit);
    let whereConditions: string[] = [];
    const params: any[] = [];
    let paramIndex = 1;

    if (filters?.course_id) {
      whereConditions.push(`course_id = $${paramIndex}`);
      params.push(filters.course_id);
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
      `SELECT COUNT(*) as total FROM course_lessons ${whereClause}`,
      params
    );
    const total = parseInt(countResult.rows[0].total, 10);

    // Get data
    params.push(pagination.limit, offset);
    const dataResult = await query(
      `SELECT * FROM course_lessons ${whereClause} ORDER BY order_index ASC, created_at DESC LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`,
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

  async findByCourseId(courseId: string): Promise<Lesson[]> {
    const result = await query(
      'SELECT * FROM course_lessons WHERE course_id = $1 AND is_active = true ORDER BY order_index ASC',
      [courseId]
    );
    return result.rows;
  }

  async findById(lessonId: string): Promise<Lesson | null> {
    const result = await query(
      'SELECT * FROM course_lessons WHERE lesson_id = $1',
      [lessonId]
    );
    return result.rows[0] || null;
  }

  async create(lessonData: {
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
    const result = await query(
      `INSERT INTO course_lessons (
        course_id, title, description, video_url, video_provider,
        video_duration, thumbnail_url, order_index, is_preview, creator_id
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      RETURNING *`,
      [
        lessonData.course_id,
        lessonData.title,
        lessonData.description || null,
        lessonData.video_url,
        lessonData.video_provider || 'youtube',
        lessonData.video_duration,
        lessonData.thumbnail_url || null,
        lessonData.order_index,
        lessonData.is_preview || false,
        lessonData.creator_id,
      ]
    );
    return result.rows[0];
  }

  async update(lessonId: string, lessonData: Partial<Lesson>): Promise<Lesson | null> {
    const fields: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;

    const allowedFields = [
      'title', 'description', 'video_url', 'video_provider', 'video_duration',
      'thumbnail_url', 'order_index', 'is_preview', 'is_active'
    ];

    Object.entries(lessonData).forEach(([key, value]) => {
      if (allowedFields.includes(key) && value !== undefined) {
        fields.push(`${key} = $${paramIndex}`);
        values.push(value);
        paramIndex++;
      }
    });

    if (fields.length === 0) {
      return this.findById(lessonId);
    }

    values.push(lessonId);
    const result = await query(
      `UPDATE course_lessons SET ${fields.join(', ')}, updated_at = CURRENT_TIMESTAMP
       WHERE lesson_id = $${paramIndex}
       RETURNING *`,
      values
    );
    return result.rows[0] || null;
  }

  async delete(lessonId: string): Promise<void> {
    await query('DELETE FROM course_lessons WHERE lesson_id = $1', [lessonId]);
  }
}
