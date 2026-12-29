import express from 'express';
import {
  getPaymentMethods,
  createPaymentMethod,
  updatePaymentMethod,
  deletePaymentMethod
} from '../controllers/paymentMethod.controller.js';
import { authorize,authenticateToken, optionalAuthenticateToken } from '../middlewares/auth.js';

const router = express.Router();

router.get('/', optionalAuthenticateToken, getPaymentMethods);
router.use(authenticateToken);
router.post('/', authorize(['admin']), createPaymentMethod);
router.put('/:id', authorize(['admin']), updatePaymentMethod);
router.delete('/:id', authorize(['admin']), deletePaymentMethod);

export default router;
