import express from 'express';
import { authenticateToken, authorize } from '../middlewares/auth.js';
import {
  createRule,
  createSettlement,
  listRules,
  listSettlements,
  previewSettlement,
  updateSettlementStatus,
  exportSettlements,
} from '../controllers/platformFee.controller.js';

const router = express.Router();
router.use(authenticateToken, authorize(['admin']));
router.get('/rules', listRules);
router.post('/rules', createRule);
router.get('/settlements', listSettlements);
router.get('/settlements/export', exportSettlements);
router.get('/settlements/preview', previewSettlement);
router.post('/settlements', createSettlement);
router.patch('/settlements/:id/status', updateSettlementStatus);
export default router;
