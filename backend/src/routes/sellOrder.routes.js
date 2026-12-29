import express from 'express';
import { createSellOrder, createBulkListing, getResalePriceQuote, getProductQuantity, getSellOrdersForBuyer,
    getSellOrderDetailForBuyer, getSellOrdersForSeller, getSellOrderDetailForSeller,
    getAllSellOrders, cancelSellOrder
 } from '../controllers/sellOrderV22.controller.js';
import { authenticateToken, authorize } from '../middlewares/auth.js'

const router = express.Router();

router.use(authenticateToken);

router.get('/product-quantities', getProductQuantity);
router.get('/resale-price', getResalePriceQuote);
router.post('/', createSellOrder);
router.post('/bulk', createBulkListing);
router.get('/for-seller', getSellOrdersForSeller);
router.get('/for-seller/:id', getSellOrderDetailForSeller);
router.post('/cancel/:id', cancelSellOrder);


router.get('/for-buyer', getSellOrdersForBuyer);
router.get('/for-buyer/:id', getSellOrderDetailForBuyer);


router.get('/all', authorize(['admin']), getAllSellOrders);


export default router;
