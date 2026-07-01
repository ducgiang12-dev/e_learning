import { Request, Response, NextFunction } from 'express';
import { NotificationService } from '../services/notification.service';
import { getPaginationParams } from '../utils/helpers';

export class NotificationController {
  private notificationService: NotificationService;

  constructor() {
    this.notificationService = new NotificationService();
  }

  getNotifications = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.userId;
      const pagination = req.query.page
        ? getPaginationParams(
            parseInt(req.query.page as string),
            parseInt(req.query.limit as string)
          )
        : undefined;
      const filters = {
        is_read: req.query.is_read === 'true' ? true : req.query.is_read === 'false' ? false : undefined,
      };

      const result = await this.notificationService.getUserNotifications(userId, pagination, filters);

      if (pagination && 'pagination' in result) {
        res.json({
          success: true,
          data: result.data,
          pagination: result.pagination,
        });
      } else {
        res.json({
          success: true,
          data: result,
        });
      }
    } catch (error) {
      next(error);
    }
  };

  getUnreadCount = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.userId;
      const count = await this.notificationService.getUnreadCount(userId);

      res.json({
        success: true,
        data: { unread_count: count },
      });
    } catch (error) {
      next(error);
    }
  };

  markAsRead = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.userId;
      const { id } = req.params;
      const notification = await this.notificationService.markAsRead(id, userId);

      res.json({
        success: true,
        data: notification,
      });
    } catch (error) {
      next(error);
    }
  };

  markAllAsRead = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.userId;
      await this.notificationService.markAllAsRead(userId);

      res.json({
        success: true,
        message: 'All notifications marked as read',
      });
    } catch (error) {
      next(error);
    }
  };

  deleteNotification = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.userId;
      const { id } = req.params;
      await this.notificationService.deleteNotification(id, userId);

      res.json({
        success: true,
        message: 'Notification deleted successfully',
      });
    } catch (error) {
      next(error);
    }
  };
}
