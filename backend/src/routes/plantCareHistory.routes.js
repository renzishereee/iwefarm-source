import express from 'express';
import {
  createCareHistory,
  deleteCareHistory,
  getBedCareHistories,
  getProductCareHistories,
  updateCareHistory,
} from '../controllers/plantCareHistory.controller.js';
import { authenticateToken, authorize } from '../middlewares/auth.js';
import upload from '../middlewares/MulterMiddleware.js';

const router = express.Router();

router.use(authenticateToken);

router.get('/product/:productId', getProductCareHistories);
router.get('/bed/:bedId', getBedCareHistories);
router.post('/', authorize(['admin', 'provider', 'staff', 'manager']), upload.array('images'), createCareHistory);
router.put('/:id', authorize(['admin', 'provider', 'staff', 'manager']), upload.array('images'), updateCareHistory);
router.delete('/:id', authorize(['admin', 'provider', 'staff', 'manager']), deleteCareHistory);

export default router;
