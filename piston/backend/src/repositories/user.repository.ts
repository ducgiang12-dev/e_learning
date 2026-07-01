import { query } from '../config/database';
import { User } from '../types';
import { PaginationParams, PaginatedResult, getOffset } from '../utils/helpers';

export class UserRepository {
  async findAll(pagination: PaginationParams, filters?: {
    role?: string;
    is_active?: boolean;
    search?: string;
  }): Promise<PaginatedResult<User>> {
    const offset = getOffset(pagination.page, pagination.limit);
    let whereConditions: string[] = [];
    const params: any[] = [];
    let paramIndex = 1;

    if (filters?.role) {
      whereConditions.push(`role = $${paramIndex}`);
      params.push(filters.role);
      paramIndex++;
    }

    if (filters?.is_active !== undefined) {
      whereConditions.push(`is_active = $${paramIndex}`);
      params.push(filters.is_active);
      paramIndex++;
    }

    if (filters?.search) {
      whereConditions.push(`(username ILIKE $${paramIndex} OR email ILIKE $${paramIndex + 1} OR full_name ILIKE $${paramIndex + 2})`);
      const searchPattern = `%${filters.search}%`;
      params.push(searchPattern, searchPattern, searchPattern);
      paramIndex += 3;
    }

    const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

    // Count total
    const countResult = await query(
      `SELECT COUNT(*) as total FROM users ${whereClause}`,
      params
    );
    const total = parseInt(countResult.rows[0].total, 10);

    // Get data
    params.push(pagination.limit, offset);
    const dataResult = await query(
      `SELECT user_id, username, email, role, full_name, user_code, phone_number, programming_level, date_of_birth, favorite_language, avatar_url, bio, is_active, created_at, updated_at, last_login 
       FROM users ${whereClause} 
       ORDER BY created_at DESC 
       LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`,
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

  async findByEmail(email: string): Promise<User | null> {
    const result = await query(
      'SELECT * FROM users WHERE email = $1',
      [email]
    );
    return result.rows[0] || null;
  }

  async findByUsername(username: string): Promise<User | null> {
    const result = await query(
      'SELECT * FROM users WHERE username = $1',
      [username]
    );
    return result.rows[0] || null;
  }

  async findById(userId: string): Promise<User | null> {
    const result = await query(
      'SELECT user_id, username, email, role, full_name, user_code, phone_number, programming_level, date_of_birth, favorite_language, avatar_url, bio, is_active, created_at, updated_at, last_login FROM users WHERE user_id = $1',
      [userId]
    );
    return result.rows[0] || null;
  }

  async create(userData: {
    username: string;
    email: string;
    password_hash: string;
    role?: string;
    full_name?: string;
    user_code?: string;
    phone_number?: string;
    programming_level?: string;
    date_of_birth?: Date;
    favorite_language?: string;
    avatar_url?: string;
    bio?: string;
    is_active?: boolean;
  }): Promise<User> {
    const result = await query(
      `INSERT INTO users (username, email, password_hash, role, full_name, user_code, phone_number, programming_level, date_of_birth, favorite_language, avatar_url, bio, is_active)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
       RETURNING user_id, username, email, role, full_name, user_code, phone_number, programming_level, date_of_birth, favorite_language, avatar_url, bio, is_active, created_at, updated_at, last_login`,
      [
        userData.username,
        userData.email,
        userData.password_hash,
        userData.role || 'user',
        userData.full_name || null,
        userData.user_code || null,
        userData.phone_number || null,
        userData.programming_level || null,
        userData.date_of_birth || null,
        userData.favorite_language || null,
        userData.avatar_url || null,
        userData.bio || null,
        userData.is_active !== undefined ? userData.is_active : true,
      ]
    );
    return result.rows[0];
  }

  async updateLastLogin(userId: string): Promise<void> {
    await query(
      'UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE user_id = $1',
      [userId]
    );
  }

  async updateProfile(userId: string, profileData: {
    full_name?: string;
    phone_number?: string;
    programming_level?: string;
    date_of_birth?: Date;
    favorite_language?: string;
    bio?: string;
    avatar_url?: string;
  }): Promise<User | null> {
    const fields: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;

    Object.entries(profileData).forEach(([key, value]) => {
      if (value !== undefined) {
        fields.push(`${key} = $${paramIndex}`);
        values.push(value);
        paramIndex++;
      }
    });

    if (fields.length === 0) {
      return this.findById(userId);
    }

    values.push(userId);
    const result = await query(
      `UPDATE users SET ${fields.join(', ')}, updated_at = CURRENT_TIMESTAMP
       WHERE user_id = $${paramIndex}
       RETURNING user_id, username, email, role, full_name, user_code, phone_number, programming_level, date_of_birth, favorite_language, avatar_url, bio, is_active, created_at, updated_at, last_login`,
      values
    );
    return result.rows[0] || null;
  }

  async update(userId: string, userData: {
    username?: string;
    email?: string;
    password_hash?: string;
    role?: string;
    full_name?: string;
    phone_number?: string;
    programming_level?: string;
    date_of_birth?: Date;
    favorite_language?: string;
    avatar_url?: string;
    bio?: string;
    is_active?: boolean;
  }): Promise<User | null> {
    const fields: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;

    const allowedFields = [
      'username', 'email', 'password_hash', 'role', 'full_name', 'phone_number',
      'programming_level', 'date_of_birth', 'favorite_language', 'avatar_url', 'bio', 'is_active'
    ];

    Object.entries(userData).forEach(([key, value]) => {
      if (allowedFields.includes(key) && value !== undefined) {
        fields.push(`${key} = $${paramIndex}`);
        values.push(value);
        paramIndex++;
      }
    });

    if (fields.length === 0) {
      return this.findById(userId);
    }

    values.push(userId);
    const result = await query(
      `UPDATE users SET ${fields.join(', ')}, updated_at = CURRENT_TIMESTAMP
       WHERE user_id = $${paramIndex}
       RETURNING user_id, username, email, role, full_name, user_code, phone_number, programming_level, date_of_birth, favorite_language, avatar_url, bio, is_active, created_at, updated_at, last_login`,
      values
    );
    return result.rows[0] || null;
  }

  async delete(userId: string): Promise<void> {
    await query('DELETE FROM users WHERE user_id = $1', [userId]);
  }

  async findByIdWithPassword(userId: string): Promise<User | null> {
    const result = await query(
      'SELECT * FROM users WHERE user_id = $1',
      [userId]
    );
    return result.rows[0] || null;
  }

  async updatePassword(userId: string, passwordHash: string): Promise<void> {
    await query(
      'UPDATE users SET password_hash = $1, updated_at = CURRENT_TIMESTAMP WHERE user_id = $2',
      [passwordHash, userId]
    );
  }
}
