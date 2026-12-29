import express from 'express';
import {
  getAllFeeOptions,
  getFeeOptionById,
  getFeeOptionsByAge,
  createFeeOption,
  updateFeeOption,
  deleteFeeOption,
  bulkCreateFeeOptions,
  toggleActiveStatus
} from '../controllers/productFeeOptions.controller.js';
import { authenticateToken, authorize } from '../middlewares/auth.js'; 

const router = express.Router();

router.get('/age/:age', getFeeOptionsByAge);

router.use(authenticateToken);
router.use(authorize(['admin']));

router.get('/', getAllFeeOptions);
router.post('/bulk', bulkCreateFeeOptions);
router.get('/:id', getFeeOptionById);
router.post('/', createFeeOption);
router.put('/:id', updateFeeOption);
router.delete('/:id', deleteFeeOption);
router.patch('/:id/toggle-status', toggleActiveStatus);

export default router;
