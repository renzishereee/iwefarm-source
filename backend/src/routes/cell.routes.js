import express from 'express';
import { CellController } from '../controllers/cell.controller.js';
import { authenticateToken, authorize } from '../middlewares/auth.js';

const router = express.Router();

router.get('/', CellController.getAll);
router.get('/with-products', authenticateToken, CellController.getCellsWithProducts);
router.get('/:id', CellController.getById);

router.use(authenticateToken);

router.post('/', authorize(['admin', 'provider']), CellController.create);
router.post('/bulk', authorize(['admin', 'provider']), CellController.createMultipleCells);
router.put('/:id', authorize(['admin', 'provider']), CellController.update);
router.delete('/:id', authorize(['admin', 'provider']), CellController.delete);

export default router;
