import express from 'express';
import {
  getUserServices,
  getProductServices,
  extendService,
  getServiceHistory,
  getAllServices,
  checkExpiringServices
} from '../controllers/productService.controller.js';
import { authenticateToken, authorize } from '../middlewares/auth.js';

const router = express.Router();

router.use(authenticateToken);

router.get('/', getUserServices);

router.get('/product/:productId', getProductServices);

router.get('/admin/all', authorize(['admin']), getAllServices);
router.post('/admin/check-expiring', authorize(['admin']), checkExpiringServices);

router.post('/:serviceId/extend', extendService);

router.get('/:serviceId/history', getServiceHistory);

export default router;
