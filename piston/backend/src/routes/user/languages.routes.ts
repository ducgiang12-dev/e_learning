import { Router } from 'express';
import { UserLanguageController } from '../../controllers/user/language.controller';
import { authenticate } from '../../middleware/auth';

const router = Router();
const languageController = new UserLanguageController();

router.use(authenticate);

router.get('/', languageController.getLanguages);

export default router;
