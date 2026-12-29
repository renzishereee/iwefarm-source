import express from 'express';
import { CommissionLevelController } from '../controllers/commissionLevel.controller.js';
import { authenticateToken, authorize } from '../middlewares/auth.js';

const router = express.Router();
router.use(authenticateToken);
router.get('/', authorize(['admin']), CommissionLevelController.list);
router.get('/:id', authorize(['admin']), CommissionLevelController.detail);
router.post('/', authorize(['admin']), CommissionLevelController.create);
router.put('/:id', authorize(['admin']), CommissionLevelController.update);
router.delete('/:id', authorize(['admin']), CommissionLevelController.remove);

export default router;
