import { Request, Response, NextFunction } from 'express';
import { UserService } from '../services/user.service';

export class UserController {
  private userService: UserService;

  constructor() {
    this.userService = new UserService();
  }

  getProfile = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.userId;
      const profile = await this.userService.getProfile(userId);

      res.json({
        success: true,
        data: profile,
      });
    } catch (error) {
      next(error);
    }
  };

  updateProfile = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.userId;
      const profileData = req.body;

      const updatedProfile = await this.userService.updateProfile(userId, profileData);

      res.json({
        success: true,
        data: updatedProfile,
      });
    } catch (error) {
      next(error);
    }
  };

  updateAvatar = async (req: Request, res: Response, next: NextFunction) => {
    console.log('[USER_CONTROLLER] updateAvatar called', {
      userId: req.user?.userId,
      file: req.file ? {
        filename: req.file.filename,
        mimetype: req.file.mimetype,
        size: req.file.size
      } : 'No file',
      body: req.body
    });

    try {
      const userId = req.user!.userId;

      if (!req.file) {
        console.error('[USER_CONTROLLER] updateAvatar: No file in request');
        return res.status(400).json({
          success: false,
          error: { message: 'Không có file được upload' },
        });
      }

      // Consistent with upload.routes.ts path generation
      const relativePath = `/images/general/${req.file.filename}`;
      console.log('[USER_CONTROLLER] updateAvatar: Updating profile', { userId, relativePath });

      const updatedProfile = await this.userService.updateProfile(userId, {
        avatar_url: relativePath
      });

      console.log('[USER_CONTROLLER] updateAvatar: Success', { userId });
      res.json({
        success: true,
        data: updatedProfile,
      });
    } catch (error: any) {
      console.error('[USER_CONTROLLER] updateAvatar error', {
        message: error.message,
        stack: error.stack
      });
      next(error);
    }
  };

  getStatistics = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.userId;
      const statistics = await this.userService.getUserStatistics(userId);

      res.json({
        success: true,
        data: statistics,
      });
    } catch (error) {
      next(error);
    }
  };

  changePassword = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.userId;
      const { current_password, new_password } = req.body;

      await this.userService.changePassword(userId, current_password, new_password);

      res.json({
        success: true,
        message: 'Đổi mật khẩu thành công',
      });
    } catch (error) {
      next(error);
    }
  };
}
