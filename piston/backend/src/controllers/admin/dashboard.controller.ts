import { Request, Response, NextFunction } from 'express';
import { query } from '../../config/database';

export class AdminDashboardController {
  getStats = async (req: Request, res: Response, next: NextFunction) => {
    try {
      // Get total users count
      const usersResult = await query('SELECT COUNT(*) as count FROM users WHERE role = $1', ['user']);
      const totalUsers = parseInt(usersResult.rows[0].count, 10);

      // Get total courses count
      const coursesResult = await query('SELECT COUNT(*) as count FROM programming_courses', []);
      const totalCourses = parseInt(coursesResult.rows[0].count, 10);

      // Get active courses count
      const activeCoursesResult = await query('SELECT COUNT(*) as count FROM programming_courses WHERE is_active = true', []);
      const activeCourses = parseInt(activeCoursesResult.rows[0].count, 10);

      // Get total enrollments count
      const enrollmentsResult = await query('SELECT COUNT(*) as count FROM course_enrollments', []);
      const totalEnrollments = parseInt(enrollmentsResult.rows[0].count, 10);

      // Get total lessons count
      const lessonsResult = await query('SELECT COUNT(*) as count FROM course_lessons', []);
      const totalLessons = parseInt(lessonsResult.rows[0].count, 10);

      res.json({
        success: true,
        data: {
          totalUsers,
          totalCourses,
          activeCourses,
          totalEnrollments,
          totalLessons,
        },
      });
    } catch (error) {
      next(error);
    }
  };

  getUsersByMonth = async (req: Request, res: Response, next: NextFunction) => {
    try {
      // Get user registrations for the last 6 months (including current month)
      // Current month is December (month 12), so we want: July, August, September, October, November, December
      const result = await query(
        `SELECT 
          DATE_TRUNC('month', created_at) as month,
          COUNT(*) as count
        FROM users
        WHERE role = 'user'
          AND created_at >= DATE_TRUNC('month', CURRENT_DATE - INTERVAL '5 months')
          AND created_at < DATE_TRUNC('month', CURRENT_DATE) + INTERVAL '1 month'
        GROUP BY DATE_TRUNC('month', created_at)
        ORDER BY month ASC`,
        []
      );

      // Fill in missing months with 0 (last 6 months including current)
      // Example: If current is Dec 2025, we want: Jul, Aug, Sep, Oct, Nov, Dec 2025
      const months: { month: string; count: number }[] = [];
      const now = new Date();
      const currentYear = now.getFullYear();
      const currentMonth = now.getMonth(); // 0-based (Dec = 11)
      
      // Calculate 6 months: from 5 months ago to current month (inclusive)
      for (let i = 5; i >= 0; i--) {
        const monthIndex = currentMonth - i;
        const year = currentYear + Math.floor(monthIndex / 12);
        const month = ((monthIndex % 12) + 12) % 12; // Handle negative months
        const month1Based = month + 1;
        const monthKey = `${year}-${month1Based < 10 ? '0' : ''}${month1Based}`;
        
        // Find matching data from query result (compare year and month)
        const found = result.rows.find((row: any) => {
          const rowDate = new Date(row.month);
          return rowDate.getFullYear() === year && rowDate.getMonth() === month;
        });
        
        months.push({
          month: monthKey,
          count: found ? parseInt(found.count, 10) : 0,
        });
      }

      res.json({
        success: true,
        data: months,
      });
    } catch (error) {
      next(error);
    }
  };

  getExercisesByCourse = async (req: Request, res: Response, next: NextFunction) => {
    try {
      // Get exercises count grouped by course
      const result = await query(
        `SELECT 
          c.course_id,
          c.course_name,
          COUNT(e.exercise_id) as exercise_count
        FROM programming_courses c
        LEFT JOIN code_exercises e ON c.course_id = e.course_id AND e.is_active = true
        WHERE c.is_active = true
        GROUP BY c.course_id, c.course_name
        HAVING COUNT(e.exercise_id) > 0
        ORDER BY exercise_count DESC, c.course_name ASC`,
        []
      );

      const data = result.rows.map((row: any) => ({
        course_name: row.course_name,
        count: parseInt(row.exercise_count, 10),
      }));

      res.json({
        success: true,
        data,
      });
    } catch (error) {
      next(error);
    }
  };

  getCoursesByLanguage = async (req: Request, res: Response, next: NextFunction) => {
    try {
      // Get courses grouped by programming language
      const result = await query(
        `SELECT 
          programming_language,
          COUNT(*) as count
        FROM programming_courses
        WHERE is_active = true
        GROUP BY programming_language
        ORDER BY count DESC, programming_language ASC`,
        []
      );

      const data = result.rows.map((row: any) => ({
        language: row.programming_language || 'Không xác định',
        count: parseInt(row.count, 10),
      }));

      res.json({
        success: true,
        data,
      });
    } catch (error) {
      next(error);
    }
  };

  getExercisesByDifficulty = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await query(
        `SELECT 
          COALESCE(difficulty, 0) as difficulty,
          COUNT(*) as count
        FROM code_exercises
        WHERE is_active = true
        GROUP BY difficulty
        ORDER BY difficulty ASC`,
        []
      );

      const difficultyLabels = ['Chưa xác định', 'Rất Dễ', 'Dễ', 'Trung Bình', 'Khó', 'Rất Khó'];
      const data = result.rows.map((row: any) => ({
        difficulty: difficultyLabels[row.difficulty] || `Độ khó ${row.difficulty}`,
        count: parseInt(row.count, 10),
        value: row.difficulty,
      }));

      res.json({
        success: true,
        data,
      });
    } catch (error) {
      next(error);
    }
  };
}



