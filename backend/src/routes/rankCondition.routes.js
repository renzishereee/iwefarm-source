import express from 'express';
import {
  getAllRankConditions,
  getRankConditionById,
  createRankCondition,
  updateRankCondition,
  deleteRankCondition
} from '../controllers/rankCondition.controller.js';
import { authenticateToken, authorize } from '../middlewares/auth.js';

const router = express.Router();

router.get('/', getAllRankConditions);
router.get('/:id', getRankConditionById);

router.use(authenticateToken);
router.post('/', authorize(['admin']), createRankCondition);
router.put('/:id', authorize(['admin']), updateRankCondition);
router.delete('/:id', authorize(['admin']), deleteRankCondition);

export default router;
