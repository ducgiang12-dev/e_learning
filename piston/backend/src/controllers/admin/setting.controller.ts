import { Request, Response, NextFunction } from 'express';
import { SettingService } from '../../services/setting.service';
import { getPaginationParams } from '../../utils/helpers';

export class AdminSettingController {
  private settingService: SettingService;

  constructor() {
    this.settingService = new SettingService();
  }

  getSettings = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const pagination = req.query.page || req.query.limit
        ? getPaginationParams(
            parseInt(req.query.page as string) || undefined,
            parseInt(req.query.limit as string) || undefined
          )
        : undefined;
      const { search } = req.query;
      
      const filters: any = {};
      if (search) filters.search = search as string;

      const result = await this.settingService.getAllSettings(pagination, filters);
      res.json({
        success: true,
        data: result.data,
        pagination: result.pagination,
      });
    } catch (error) {
      next(error);
    }
  };

  getSettingById = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const setting = await this.settingService.getSettingById(id);
      res.json({
        success: true,
        data: setting,
      });
    } catch (error) {
      next(error);
    }
  };

  createSetting = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const modifierId = req.user!.userId;
      const setting = await this.settingService.createSetting({
        ...req.body,
        modifier_id: modifierId,
      });
      res.status(201).json({
        success: true,
        data: setting,
      });
    } catch (error) {
      next(error);
    }
  };

  updateSetting = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const modifierId = req.user!.userId;
      const setting = await this.settingService.updateSetting(id, {
        ...req.body,
        modifier_id: modifierId,
      });
      res.json({
        success: true,
        data: setting,
      });
    } catch (error) {
      next(error);
    }
  };

  deleteSetting = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      await this.settingService.deleteSetting(id);
      res.json({
        success: true,
        message: 'Setting deleted successfully',
      });
    } catch (error) {
      next(error);
    }
  };
}












