import express from 'express';
import {
  getSeoSettings,
  createSeoSetting,
  updateSeoSetting,
  deleteSeoSetting
} from '../controllers/seoSetting.controller.js';
import { authenticateToken, authorize } from '../middlewares/auth.js';

const router = express.Router();

router.get('/', getSeoSettings);
router.post('/', authenticateToken, authorize(['admin']), createSeoSetting);
router.put('/:id', authenticateToken, authorize(['admin']), updateSeoSetting);
router.delete('/:id', authenticateToken, authorize(['admin']), deleteSeoSetting);

export default router;
