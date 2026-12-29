import express from 'express';
import { CartController } from '../controllers/cart.controller.js';
import { authenticateToken } from '../middlewares/auth.js';

const router = express.Router();

router.use(authenticateToken);
router.get('/', CartController.getCart);
router.post('/add', CartController.addItem);
router.put('/item/:itemId', CartController.updateItem);
router.delete('/item/:itemId', CartController.removeItem);
router.delete('/clear', CartController.clearCart);

export default router;
