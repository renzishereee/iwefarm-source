import express from 'express';
import { createBuyOrder, uploadPaymentProof, confirmReceivedMoney, listBuyOrders,
    listUserTradings, marketBuy, getOrderbook, getHistory, getPriceChart, getIndex,
    rejectPaymentProof, cancelTradingBySeller,
 } from '../controllers/trading.controller.js';
import { addToCart, getCart, getCartCount, removeFromCart, checkoutCart } from '../controllers/tradingCart.controller.js';
import { toggleFavorite, listFavorites, listFavoriteIds, createReview, getSellerReviews, setSellerVerified } from '../controllers/marketplaceSocial.controller.js';
import { getTradingTimeline, getUserReputation, getPendingReviews, getMyTradingHistory } from '../controllers/tradingTransparency.controller.js';
import { authenticateToken, authorize } from '../middlewares/auth.js';
import upload from '../middlewares/MulterMiddleware.js';
import { pinVerification } from '../middlewares/pinVerification.js';

const router = express.Router();

router.use(authenticateToken);
router.post('/', pinVerification.optionalPin, createBuyOrder);
router.post('/market-buy', pinVerification.optionalPin, marketBuy);
router.post('/upload-payment-proof', upload.single('payment_proof'), uploadPaymentProof);
router.post('/confirm-received-money', pinVerification.optionalPin, confirmReceivedMoney);
router.post('/reject-payment-proof', rejectPaymentProof);
router.post('/cancel-by-seller', cancelTradingBySeller);
router.get('/get-buy-orders-for-sell-order', listBuyOrders);
router.get('/orderbook', getOrderbook);
router.get('/history', getHistory);
router.get('/price-chart', getPriceChart);
router.get('/index', getIndex);

router.get('/user-tradings', listUserTradings);

router.get('/cart/count', getCartCount);
router.post('/cart/checkout', pinVerification.optionalPin, checkoutCart);
router.get('/cart', getCart);
router.post('/cart', addToCart);
router.delete('/cart/:sellOrderId', removeFromCart);

router.get('/favorites/ids', listFavoriteIds);
router.get('/favorites', listFavorites);
router.post('/favorites', toggleFavorite);
router.get('/reviews/pending', getPendingReviews);
router.get('/reviews', getSellerReviews);
router.post('/reviews', createReview);

router.get('/reputation', getUserReputation);
router.get('/my-history', getMyTradingHistory);
router.get('/:id/timeline', getTradingTimeline);
router.put('/admin/seller-verified', authorize(['admin']), setSellerVerified);

export default router;
