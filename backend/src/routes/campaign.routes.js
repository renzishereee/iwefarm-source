import express from 'express';
import {
  getFirstVerifiedFreeTreeCampaign,
  getFirstVerifiedFreeTreeRewardsByAdmin,
  grantFirstVerifiedFreeTreeByAdmin,
} from '../controllers/campaign.controller.js';
import { authenticateToken, authorize, optionalAuthenticateToken } from '../middlewares/auth.js';

const router = express.Router();

router.get('/admin/first-verified-free-tree/rewards', authenticateToken, authorize(['admin']), getFirstVerifiedFreeTreeRewardsByAdmin);
router.post('/admin/first-verified-free-tree/grant', authenticateToken, authorize(['admin']), grantFirstVerifiedFreeTreeByAdmin);
router.get('/first-verified-free-tree', optionalAuthenticateToken, getFirstVerifiedFreeTreeCampaign);

export default router;
