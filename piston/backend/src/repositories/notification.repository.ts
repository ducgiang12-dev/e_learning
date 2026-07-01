import { query } from '../config/database';
import { Notification } from '../types';
import { getOffset, PaginationParams, PaginatedResult } from '../utils/helpers';

export class NotificationRepository {
  async findByUserId(
    userId: string,
    pagination?: PaginationParams,
    filters?: { is_read?: boolean }
  ): Promise<PaginatedResult<Notification> | Notification[]> {
    let whereConditions = ['user_id = $1'];
    const params: any[] = [userId];
    let paramIndex = 2;

    if (filters?.is_read !== undefined) {
      whereConditions.push(`is_read = $${paramIndex}`);
      params.push(filters.is_read);
      paramIndex++;
    }

    const whereClause = `WHERE ${whereConditions.join(' AND ')}`;

    if (pagination) {
      // Count total
      const countResult = await query(
        `SELECT COUNT(*) as total FROM notifications ${whereClause}`,
        params
      );
      const total = parseInt(countResult.rows[0].total, 10);

      // Get data
      const offset = getOffset(pagination.page, pagination.limit);
      params.push(pagination.limit, offset);
      const dataResult = await query(
        `SELECT * FROM notifications ${whereClause} ORDER BY created_at DESC LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`,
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
    } else {
      // Return all without pagination
      const result = await query(
        `SELECT * FROM notifications ${whereClause} ORDER BY created_at DESC LIMIT 50`,
        params
      );
      return result.rows;
    }
  }

  async findById(notificationId: string): Promise<Notification | null> {
    const result = await query(
      'SELECT * FROM notifications WHERE notification_id = $1',
      [notificationId]
    );
    return result.rows[0] || null;
  }

  async create(notificationData: {
    user_id: string;
    type: string;
    title: string;
    message: string;
    related_id?: string;
    related_type?: string;
  }): Promise<Notification> {
    const result = await query(
      `INSERT INTO notifications (user_id, type, title, message, related_id, related_type)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [
        notificationData.user_id,
        notificationData.type,
        notificationData.title,
        notificationData.message,
        notificationData.related_id || null,
        notificationData.related_type || null,
      ]
    );
    return result.rows[0];
  }

  async markAsRead(notificationId: string, userId: string): Promise<Notification | null> {
    const result = await query(
      `UPDATE notifications 
       SET is_read = true, read_at = CURRENT_TIMESTAMP
       WHERE notification_id = $1 AND user_id = $2
       RETURNING *`,
      [notificationId, userId]
    );
    return result.rows[0] || null;
  }

  async markAllAsRead(userId: string): Promise<void> {
    await query(
      `UPDATE notifications 
       SET is_read = true, read_at = CURRENT_TIMESTAMP
       WHERE user_id = $1 AND is_read = false`,
      [userId]
    );
  }

  async getUnreadCount(userId: string): Promise<number> {
    const result = await query(
      'SELECT COUNT(*) as count FROM notifications WHERE user_id = $1 AND is_read = false',
      [userId]
    );
    return parseInt(result.rows[0].count, 10);
  }

  async delete(notificationId: string, userId: string): Promise<void> {
    await query(
      'DELETE FROM notifications WHERE notification_id = $1 AND user_id = $2',
      [notificationId, userId]
    );
  }
}
