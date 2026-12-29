import express from 'express';
import {
  getSettings,
  createSetting,
  updateSetting,
  deleteSetting,
  getSettingsByPublic
} from '../controllers/setting.controller.js';
import { authorize } from '../middlewares/auth.js';
import { authenticateToken } from '../middlewares/auth.js';
import upload from '../middlewares/MulterMiddleware.js';
const router = express.Router();

router.get('/public', getSettingsByPublic);
router.use(authenticateToken);
router.use(authorize(['admin']));
router.get('/', getSettings);
router.post('/', createSetting);
router.put('/:id', upload.single('image'), updateSetting);
router.delete('/:id', deleteSetting);

export default router;
