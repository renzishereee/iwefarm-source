import express from 'express';
import { authenticateToken, authorize } from '../middlewares/auth.js';
import {
  listPendingCommissions,
  approveCommissions,
  rejectCommissions,
  payCommissionBatch,
  listPaymentBatches,
  getMonthlyBonusSummary,
  payMonthlyBonus,
} from '../controllers/commissionWorkflow.controller.js';
import { getMyProgress, listQuotas, updateQuota } from '../controllers/networkQuota.controller.js';
import {
  getNetworkTree,
  getMemberSummary,
  updateMemberRole,
  changeMemberReferrer,
} from '../controllers/network.controller.js';
import {
  getNetworkDashboard,
  getNetworkCustomers,
  getCommissionReport,
  getSalesReport,
  exportNetworkReport,
} from '../controllers/networkReport.controller.js';

const router = express.Router();

router.use(authenticateToken);

router.get('/tree', getNetworkTree);
router.get('/members/:id/summary', getMemberSummary);
router.patch('/members/:id/role', updateMemberRole);
router.patch('/members/:id/referrer', changeMemberReferrer);

router.get('/dashboard', getNetworkDashboard);
router.get('/customers', getNetworkCustomers);
router.get('/commission-report', getCommissionReport);
router.get('/sales-report', getSalesReport);
router.get('/export', exportNetworkReport);

const adminOnly = authorize(['admin', 'staff']);
router.get('/admin/commission/pending', adminOnly, listPendingCommissions);
router.post('/admin/commission/approve', adminOnly, approveCommissions);
router.post('/admin/commission/reject', adminOnly, rejectCommissions);
router.post('/admin/commission/pay-batch', adminOnly, payCommissionBatch);
router.get('/admin/commission/batches', adminOnly, listPaymentBatches);
router.get('/admin/commission/monthly-bonus', adminOnly, getMonthlyBonusSummary);
router.post('/admin/commission/monthly-bonus/pay', adminOnly, payMonthlyBonus);

router.get('/progress', getMyProgress);
router.get('/admin/quotas', adminOnly, listQuotas);
router.put('/admin/quotas/:id', adminOnly, updateQuota);

export default router;
