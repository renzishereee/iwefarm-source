import express from 'express';
import {
  acceptBuyRequest,
  cancelBuyRequest,
  createBuyRequest,
  getMarketBuyRequests,
  getMyBuyRequests,
  getSellerMatchedBuyRequests,
  getPlantTypes,
  getAgeClassPriceInfo,
  marketSell,
} from '../controllers/buyOrder.controller.js';
import { authenticateToken } from '../middlewares/auth.js';
import { pinVerification } from '../middlewares/pinVerification.js';

const router = express.Router();

router.use(authenticateToken);

const pinForImmediatePointMatch = (req, res, next) => {
  const usesPoints = req.body?.payment_method !== 'banking';
  const autoMatch = req.body?.match_mode !== 'manual';
  if (usesPoints && autoMatch) return pinVerification.optionalPin(req, res, next);
  return next();
};

router.post('/', pinForImmediatePointMatch, createBuyRequest);
router.get('/plant-types', getPlantTypes);
router.get('/age-price', getAgeClassPriceInfo);
router.post('/market-sell', pinVerification.optionalPin, marketSell);
router.get('/market', getMarketBuyRequests);
router.get('/my', getMyBuyRequests);
router.get('/seller-matches', getSellerMatchedBuyRequests);
router.post('/:id/accept', pinVerification.optionalPin, acceptBuyRequest);
router.post('/:id/cancel', cancelBuyRequest);

export default router;
