import express from 'express';
import { RankTreeController } from '../controllers/rankTree.controller.js';
import { authenticateToken, authorize } from '../middlewares/auth.js'

const router = express.Router();

router.use(authenticateToken);
router.use(authorize(['admin']));

router.get('/tree', RankTreeController.getRankTree);

router.get('/rank/:rankId', RankTreeController.getRankDetail);

router.get('/user/:userId/downline', RankTreeController.getUserDownlineTree);

router.get('/statistics', RankTreeController.getRankStatistics);

export default router;