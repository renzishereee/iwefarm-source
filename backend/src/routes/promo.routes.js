import express from 'express';
import {
  getBonusTreePromo,
  previewBonusTreePromo,
} from '../controllers/promo.controller.js';

const router = express.Router();

router.get('/bonus-tree', getBonusTreePromo);
router.post('/bonus-tree/preview', previewBonusTreePromo);

export default router;
