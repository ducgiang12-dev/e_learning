import { UserRepository } from '../repositories/user.repository';
import { NotFoundError, ValidationError } from '../utils/errors';
import { User } from '../types';
import { PaginationParams, PaginatedResult } from '../utils/helpers';
import bcrypt from 'bcrypt';

export class UserService {
  private userRepository: UserRepository;

  constructor() {
    this.userRepository = new UserRepository();
  }

  async getAllUsers(pagination: PaginationParams, filters?: {
    role?: string;
    is_active?: boolean;
    search?: string;
  }): Promise<PaginatedResult<Omit<User, 'password_hash'>>> {
    const result = await this.userRepository.findAll(pagination, filters);
    return {
      ...result,
      data: result.data.map((user) => {
        const { password_hash: _, ...userWithoutPassword } = user;
        return userWithoutPassword as Omit<User, 'password_hash'>;
      }),
    };
  }

  async getUserById(userId: string): Promise<Omit<User, 'password_hash'>> {
    const user = await this.userRepository.findById(userId);
    if (!user) {
      throw new NotFoundError('User');
    }
    const { password_hash: _, ...userWithoutPassword } = user;
    return userWithoutPassword as Omit<User, 'password_hash'>;
  }

  async createUser(userData: {
    username: string;
    email: string;
    password: string;
    role?: string;
    full_name?: string;
    phone_number?: string;
    programming_level?: string;
    date_of_birth?: Date | string;
    favorite_language?: string;
    avatar_url?: string;
    bio?: string;
    is_active?: boolean;
  }): Promise<Omit<User, 'password_hash'>> {
    // Check if username or email already exists
    const existingUser = await this.userRepository.findByEmail(userData.email);
    if (existingUser) {
      throw new Error('Email already exists');
    }

    const existingUsername = await this.userRepository.findByUsername(userData.username);
    if (existingUsername) {
      throw new Error('Username already exists');
    }

    // Hash password
    const password_hash = await bcrypt.hash(userData.password, 10);

    // Create user
    const user = await this.userRepository.create({
      ...userData,
      password_hash,
      date_of_birth: userData.date_of_birth ? new Date(userData.date_of_birth) : undefined,
    });

    const { password_hash: _, ...userWithoutPassword } = user;
    return userWithoutPassword as Omit<User, 'password_hash'>;
  }

  async updateUser(userId: string, userData: {
    username?: string;
    email?: string;
    password?: string;
    role?: string;
    full_name?: string;
    phone_number?: string;
    programming_level?: string;
    date_of_birth?: Date | string;
    favorite_language?: string;
    avatar_url?: string;
    bio?: string;
    is_active?: boolean;
  }): Promise<Omit<User, 'password_hash'>> {
    const user = await this.userRepository.findById(userId);
    if (!user) {
      throw new NotFoundError('User');
    }

    // Check if email is being changed and already exists
    if (userData.email && userData.email !== user.email) {
      const existingUser = await this.userRepository.findByEmail(userData.email);
      if (existingUser) {
        throw new Error('Email already exists');
      }
    }

    // Check if username is being changed and already exists
    if (userData.username && userData.username !== user.username) {
      const existingUsername = await this.userRepository.findByUsername(userData.username);
      if (existingUsername) {
        throw new Error('Username already exists');
      }
    }

    // Hash password if provided
    const updateData: any = { ...userData };
    if (userData.password) {
      updateData.password_hash = await bcrypt.hash(userData.password, 10);
      delete updateData.password;
    }

    if (userData.date_of_birth) {
      updateData.date_of_birth = new Date(userData.date_of_birth);
    }

    const updated = await this.userRepository.update(userId, updateData);
    if (!updated) {
      throw new NotFoundError('User');
    }

    const { password_hash: _, ...userWithoutPassword } = updated;
    return userWithoutPassword as Omit<User, 'password_hash'>;
  }

  async deleteUser(userId: string): Promise<void> {
    const user = await this.userRepository.findById(userId);
    if (!user) {
      throw new NotFoundError('User');
    }
    await this.userRepository.delete(userId);
  }

  async getProfile(userId: string): Promise<Omit<User, 'password_hash'>> {
    const user = await this.userRepository.findById(userId);
    if (!user) {
      throw new NotFoundError('User');
    }

    const { password_hash: _, ...userWithoutPassword } = user;
    return userWithoutPassword as Omit<User, 'password_hash'>;
  }

  async updateProfile(userId: string, profileData: {
    full_name?: string;
    phone_number?: string;
    programming_level?: string;
    date_of_birth?: Date;
    favorite_language?: string;
    bio?: string;
    avatar_url?: string;
  }): Promise<Omit<User, 'password_hash'>> {
    const user = await this.userRepository.updateProfile(userId, profileData);
    if (!user) {
      throw new NotFoundError('User');
    }

    const { password_hash: _, ...userWithoutPassword } = user;
    return userWithoutPassword as Omit<User, 'password_hash'>;
  }

  async getUserStatistics(userId: string): Promise<{
    enrolled_courses: number;
    completed_courses: number;
    completed_lessons: number;
    total_lessons_in_enrolled: number;
    total_exercises_attempted: number;
    passed_exercises: number;
    average_score: number;
    total_learning_time_minutes: number;
  }> {
    const { pool } = await import('../config/database');

    // Get enrolled courses count
    const enrolledResult = await pool.query(
      `SELECT COUNT(*) as count FROM course_enrollments WHERE user_id = $1`,
      [userId]
    );
    const enrolledCourses = parseInt(enrolledResult.rows[0].count || '0', 10);

    // Get completed courses count (all lessons in course are completed)
    const completedCoursesResult = await pool.query(
      `SELECT COUNT(DISTINCT ce.course_id) as count
       FROM course_enrollments ce
       WHERE ce.user_id = $1
       AND NOT EXISTS (
         SELECT 1 FROM course_lessons cl
         WHERE cl.course_id = ce.course_id AND cl.is_active = true
         AND NOT EXISTS (
           SELECT 1 FROM user_lesson_progress ulp
           WHERE ulp.user_id = $1 AND ulp.lesson_id = cl.lesson_id AND ulp.is_completed = true
         )
       )
       AND EXISTS (SELECT 1 FROM course_lessons cl2 WHERE cl2.course_id = ce.course_id AND cl2.is_active = true)`,
      [userId]
    );
    const completedCourses = parseInt(completedCoursesResult.rows[0].count || '0', 10);

    // Get completed lessons count
    const completedLessonsResult = await pool.query(
      `SELECT COUNT(*) as count FROM user_lesson_progress WHERE user_id = $1 AND is_completed = true`,
      [userId]
    );
    const completedLessons = parseInt(completedLessonsResult.rows[0].count || '0', 10);

    // Get total lessons in enrolled courses
    const totalLessonsResult = await pool.query(
      `SELECT COUNT(DISTINCT cl.lesson_id) as count
       FROM course_lessons cl
       INNER JOIN course_enrollments ce ON cl.course_id = ce.course_id
       WHERE ce.user_id = $1 AND cl.is_active = true`,
      [userId]
    );
    const totalLessonsInEnrolled = parseInt(totalLessonsResult.rows[0].count || '0', 10);

    // Get total exercises attempted
    const exercisesAttemptedResult = await pool.query(
      `SELECT COUNT(DISTINCT exercise_id) as count FROM student_submissions WHERE user_id = $1`,
      [userId]
    );
    const totalExercisesAttempted = parseInt(exercisesAttemptedResult.rows[0].count || '0', 10);

    // Get passed exercises count
    const passedExercisesResult = await pool.query(
      `SELECT COUNT(DISTINCT exercise_id) as count FROM student_submissions WHERE user_id = $1 AND status = 'passed'`,
      [userId]
    );
    const passedExercises = parseInt(passedExercisesResult.rows[0].count || '0', 10);

    // Get average score
    const avgScoreResult = await pool.query(
      `SELECT COALESCE(AVG(score), 0) as avg_score FROM student_submissions WHERE user_id = $1 AND status = 'passed'`,
      [userId]
    );
    const averageScore = parseFloat(parseFloat(avgScoreResult.rows[0].avg_score || '0').toFixed(2));

    // Get total learning time (sum of video_duration for completed lessons, in minutes)
    const learningTimeResult = await pool.query(
      `SELECT COALESCE(SUM(cl.video_duration), 0) / 60 as minutes
       FROM user_lesson_progress ulp
       INNER JOIN course_lessons cl ON ulp.lesson_id = cl.lesson_id
       WHERE ulp.user_id = $1 AND ulp.is_completed = true`,
      [userId]
    );
    const totalLearningTimeMinutes = parseInt(learningTimeResult.rows[0].minutes || '0', 10);

    return {
      enrolled_courses: enrolledCourses,
      completed_courses: completedCourses,
      completed_lessons: completedLessons,
      total_lessons_in_enrolled: totalLessonsInEnrolled,
      total_exercises_attempted: totalExercisesAttempted,
      passed_exercises: passedExercises,
      average_score: averageScore,
      total_learning_time_minutes: totalLearningTimeMinutes,
    };
  }

  async changePassword(userId: string, currentPassword: string, newPassword: string): Promise<void> {
    // Get user with password_hash
    const user = await this.userRepository.findByIdWithPassword(userId);
    if (!user) {
      throw new NotFoundError('User');
    }

    // Verify current password
    const isMatch = await bcrypt.compare(currentPassword, user.password_hash);
    if (!isMatch) {
      throw new ValidationError('Mật khẩu hiện tại không đúng');
    }

    // Check if new password is same as old password
    const isSamePassword = await bcrypt.compare(newPassword, user.password_hash);
    if (isSamePassword) {
      throw new ValidationError('Mật khẩu mới không được trùng với mật khẩu hiện tại');
    }

    // Hash new password
    const newPasswordHash = await bcrypt.hash(newPassword, 10);

    // Update password
    await this.userRepository.updatePassword(userId, newPasswordHash);
  }
}
