import { Router } from 'express';
import { AdminSettingController } from '../../controllers/admin/setting.controller';
import { authenticate, requireAdmin } from '../../middleware/auth';
import { validate } from '../../middleware/validator';
import { z } from 'zod';

const router = Router();
const settingController = new AdminSettingController();

// All routes require admin authentication
router.use(authenticate);
router.use(requireAdmin);

// Validation schemas
const createSettingSchema = z.object({
  body: z.object({
    setting_key: z.string().min(1).max(100),
    setting_value: z.string().nullable().optional(),
    description: z.string().nullable().optional(),
  }),
});

const updateSettingSchema = z.object({
  body: z.object({
    setting_key: z.string().min(1).max(100).optional(),
    setting_value: z.string().nullable().optional(),
    description: z.string().nullable().optional(),
  }),
});

// Routes
router.get('/', settingController.getSettings);
router.get('/:id', settingController.getSettingById);
router.post('/', validate(createSettingSchema), settingController.createSetting);
router.put('/:id', validate(updateSettingSchema), settingController.updateSetting);
router.delete('/:id', settingController.deleteSetting);

export default router;












