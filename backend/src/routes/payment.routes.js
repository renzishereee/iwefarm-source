import express from 'express';
import {
  sepayRedirect,
  sepayCallback,
  sepayWebhook,
  sepayPaymentGatewayIpn,
  simulatePayment,
  listUnmatchedTransactions,
  suggestOrdersForUnmatched,
  assignUnmatchedTransaction,
  ignoreUnmatchedTransaction,
} from '../controllers/payment.controller.js';
import { requireAuth } from '../middlewares/auth.js';
import { paymentLimiter } from '../middlewares/rateLimiter.js';

const router = express.Router();

router.get('/sepay/redirect', sepayRedirect);

router.get('/sepay/callback', sepayCallback);

router.post('/sepay-webhook', sepayWebhook);

router.post('/sepay/ipn', sepayPaymentGatewayIpn);

router.post('/sepay/simulate', paymentLimiter, ...requireAuth(['admin']), simulatePayment);

router.get('/unmatched-transactions', ...requireAuth(['admin']), listUnmatchedTransactions);
router.get('/unmatched-transactions/:id/suggestions', ...requireAuth(['admin']), suggestOrdersForUnmatched);
router.post('/unmatched-transactions/:id/assign', ...requireAuth(['admin']), assignUnmatchedTransaction);
router.post('/unmatched-transactions/:id/ignore', ...requireAuth(['admin']), ignoreUnmatchedTransaction);

export default router;
