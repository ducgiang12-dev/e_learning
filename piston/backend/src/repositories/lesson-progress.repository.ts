import { pool } from '../config/database';
import { NotFoundError } from '../utils/errors';

export interface LessonProgress {
  progress_id: string;
  user_id: string;
  lesson_id: string;
  enrollment_id: string;
  watch_progress: number;
  is_completed: boolean;
  last_watched_at: Date;
  completed_at: Date | null;
}

export class LessonProgressRepository {
  async findByUserAndLesson(userId: string, lessonId: string): Promise<LessonProgress | null> {
    const result = await pool.query(
      `SELECT * FROM user_lesson_progress 
       WHERE user_id = $1 AND lesson_id = $2`,
      [userId, lessonId]
    );
    return result.rows[0] || null;
  }

  async createOrUpdate(data: {
    userId: string;
    lessonId: string;
    enrollmentId: string;
    watchProgress: number;
  }): Promise<LessonProgress> {
    const { userId, lessonId, enrollmentId, watchProgress } = data;
    
    // Check existing record
    const existing = await this.findByUserAndLesson(userId, lessonId);
    
    // Determine isCompleted: if already completed, keep it true forever
    // Otherwise, calculate based on current progress
    const isCompleted = existing?.is_completed 
      ? true  // Nếu đã completed, giữ nguyên true vĩnh viễn
      : (watchProgress >= 90);  // Nếu chưa, tính toán bình thường
    
    if (existing) {
      // Update existing
      const result = await pool.query(
        `UPDATE user_lesson_progress 
         SET watch_progress = $1,
             is_completed = $2,
             last_watched_at = CURRENT_TIMESTAMP,
             completed_at = CASE 
               WHEN $2 = TRUE AND completed_at IS NULL THEN CURRENT_TIMESTAMP 
               ELSE completed_at 
             END
         WHERE user_id = $3 AND lesson_id = $4
         RETURNING *`,
        [watchProgress, isCompleted, userId, lessonId]
      );
      return result.rows[0];
    } else {
      // Create new
      const result = await pool.query(
        `INSERT INTO user_lesson_progress 
         (user_id, lesson_id, enrollment_id, watch_progress, is_completed, completed_at)
         VALUES ($1, $2, $3, $4, $5, CASE WHEN $5 = TRUE THEN CURRENT_TIMESTAMP ELSE NULL END)
         RETURNING *`,
        [userId, lessonId, enrollmentId, watchProgress, isCompleted]
      );
      return result.rows[0];
    }
  }

  async getCompletedLessonsCount(userId: string, courseId: string): Promise<number> {
    const result = await pool.query(
      `SELECT COUNT(DISTINCT ulp.lesson_id) as count
       FROM user_lesson_progress ulp
       INNER JOIN course_lessons cl ON ulp.lesson_id = cl.lesson_id
       WHERE ulp.user_id = $1 
         AND cl.course_id = $2 
         AND ulp.is_completed = TRUE
         AND cl.is_active = TRUE`,
      [userId, courseId]
    );
    return parseInt(result.rows[0].count || '0', 10);
  }

  async getTotalLessonsCount(courseId: string): Promise<number> {
    const result = await pool.query(
      `SELECT COUNT(*) as count
       FROM course_lessons
       WHERE course_id = $1 AND is_active = TRUE`,
      [courseId]
    );
    return parseInt(result.rows[0].count || '0', 10);
  }

  async getUserProgressByCourse(userId: string, courseId: string): Promise<LessonProgress[]> {
    const result = await pool.query(
      `SELECT ulp.*
       FROM user_lesson_progress ulp
       INNER JOIN course_lessons cl ON ulp.lesson_id = cl.lesson_id
       WHERE ulp.user_id = $1 AND cl.course_id = $2
       ORDER BY cl.order_index`,
      [userId, courseId]
    );
    return result.rows;
  }
}


