import express from 'express'
import {
  getShippingFees,
  getShippingFeeById,
  createShippingFee,
  updateShippingFee,
  deleteShippingFee,
  getActiveShippingFees
} from '../controllers/shippingFee.controller.js'
import { authenticateToken, authorize } from '../middlewares/auth.js'

const router = express.Router()

router.get('/', getActiveShippingFees)

router.use(authenticateToken);

router.get('/admin', authorize(['admin']), getShippingFees)
router.get('/admin/:id', authorize(['admin']), getShippingFeeById)
router.post('/admin', authorize(['admin']), createShippingFee)
router.put('/admin/:id', authorize(['admin']), updateShippingFee)
router.delete('/admin/:id', authorize(['admin']), deleteShippingFee)

export default router