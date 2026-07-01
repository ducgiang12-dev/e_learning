import { NotificationRepository } from '../repositories/notification.repository';
import { NotFoundError } from '../utils/errors';
import { Notification } from '../types';
import { PaginationParams, PaginatedResult } from '../utils/helpers';

export class NotificationService {
  private notificationRepository: NotificationRepository;

  constructor() {
    this.notificationRepository = new NotificationRepository();
  }

  async getUserNotifications(
    userId: string,
    pagination?: PaginationParams,
    filters?: { is_read?: boolean }
  ): Promise<PaginatedResult<Notification> | Notification[]> {
    return this.notificationRepository.findByUserId(userId, pagination, filters);
  }

  async getUnreadCount(userId: string): Promise<number> {
    return this.notificationRepository.getUnreadCount(userId);
  }

  async createNotification(notificationData: {
    user_id: string;
    type: string;
    title: string;
    message: string;
    related_id?: string;
    related_type?: string;
  }): Promise<Notification> {
    return this.notificationRepository.create(notificationData);
  }

  async markAsRead(notificationId: string, userId: string): Promise<Notification> {
    const notification = await this.notificationRepository.markAsRead(notificationId, userId);
    if (!notification) {
      throw new NotFoundError('Notification');
    }
    return notification;
  }

  async markAllAsRead(userId: string): Promise<void> {
    await this.notificationRepository.markAllAsRead(userId);
  }

  async deleteNotification(notificationId: string, userId: string): Promise<void> {
    await this.notificationRepository.delete(notificationId, userId);
  }
}
