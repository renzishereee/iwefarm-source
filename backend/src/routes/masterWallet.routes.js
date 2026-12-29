import { Router } from 'express';
import { 
  getMasterWallet, 
  depositToMasterWallet, 
  withdrawFromMasterWallet,
  getMasterWalletTransactionHistory,
  getMasterWalletDetailedLogs,
  getMasterWalletSummary,
  exportMasterWalletLogsToExcel,
  transferForUserWallet
} from '../controllers/masterWallet.controller.js';
import { authenticateToken, authorize } from '../middlewares/auth.js'

const router = Router();
router.use(authenticateToken);
router.get('/', authorize('admin'), getMasterWallet);

router.post('/deposit', authorize('admin'), depositToMasterWallet);

router.post('/withdraw', authorize('admin'), withdrawFromMasterWallet);

router.get('/logs/detailed', authorize('admin'), getMasterWalletDetailedLogs);

router.get('/logs/export', authorize('admin'), exportMasterWalletLogsToExcel);

router.get('/summary', authorize('admin'), getMasterWalletSummary);

router.post('/transfer-to-user', authorize('admin'), transferForUserWallet);

export default router;
