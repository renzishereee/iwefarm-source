import express from 'express'
import {
  getOrders,
  getOrderById,
  updateOrder,
  deleteOrder,
  createOrderFromCartItems,
  createOrderFromProduct,
  createOrderFromProcessedGinseng,
  cancelOrder,
  payOrder,
  getOrdersByAdmin,
  exportInvoicesByAdmin
} from '../controllers/order.controller.js'
import { authenticateToken, authorize } from '../middlewares/auth.js'
import { pinVerification } from '../middlewares/pinVerification.js'
import { orderLimiter, paymentLimiter } from '../middlewares/rateLimiter.js'
import {
  createAreaOrder,
  getAreaOrderPreview,
} from '../controllers/areaOrder.controller.js'

const router = express.Router()


router.use(authenticateToken);


router.post('/from-cart-items', orderLimiter, createOrderFromCartItems);

router.post('/from-product', orderLimiter, createOrderFromProduct);

router.post('/from-processed-ginseng', orderLimiter, createOrderFromProcessedGinseng);
router.get('/area/preview', getAreaOrderPreview);
router.post('/area', orderLimiter, createAreaOrder);
router.get('/admin', authorize(['admin', 'provider', 'staff', 'manager']), getOrdersByAdmin)
router.get('/admin/export-invoices', authorize(['admin', 'provider', 'staff', 'manager']), exportInvoicesByAdmin)
router.get('/', getOrders)
router.get('/:id', getOrderById)
router.post('/:id/pay', paymentLimiter, pinVerification.pinForOrderPayment, payOrder)
router.put('/:id/cancel', cancelOrder);

router.put('/:id', authorize(['admin', 'provider', 'staff', 'manager']), updateOrder)
router.delete('/:id', authorize(['admin']), deleteOrder)

export default router
