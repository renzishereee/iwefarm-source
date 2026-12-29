
import express from 'express'
import {
  getTransactions,
  getTransactionById,
  createTransaction,
  updateTransaction,
  deleteTransaction,
  getMyTransactions
} from '../controllers/transaction.controller.js'
import { authenticateToken, authorize } from '../middlewares/auth.js'

const router = express.Router()

router.use(authenticateToken);
router.get('/user', getMyTransactions);
router.get('/', getTransactions)
router.get('/:id', getTransactionById)

router.post('/', authorize(['admin']), createTransaction)
router.put('/:id', authorize(['admin']), updateTransaction)
router.delete('/:id', authorize(['admin']), deleteTransaction)

export default router
