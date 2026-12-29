import express from 'express'
import {
  getWallets,
  getWalletById,
  createWallet,
  updateWallet,
  deleteWallet,
  requestTopup,
  getWalletByUser,
  transferPoints,
  getWalletTransactionHistory,
  getSystemWalletSummary,
  exportWalletHistoryToExcel
} from '../controllers/wallet.controller.js'
import { authenticateToken, authorize } from '../middlewares/auth.js'
import { pinVerification } from '../middlewares/pinVerification.js'

const router = express.Router()

router.use(authenticateToken);
router.get('/history', authorize(['admin','provider','user']), getWalletTransactionHistory);
router.get('/export/:wallet_id', authorize(['admin','provider','user']), exportWalletHistoryToExcel);
router.get('/system/summary', authorize(['admin']), getSystemWalletSummary);
router.get('/', getWallets)
router.get('/user', getWalletByUser)
router.post('/topup', requestTopup)
router.get('/:id', getWalletById)
router.post('/transfer', pinVerification.requirePin, transferPoints)

export default router
