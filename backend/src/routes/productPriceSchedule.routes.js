import express from 'express';
import {
  getAllPriceSchedule,
  getPriceByMonth,
  getPriceByDay,
  getCurrentPriceByBirthDate,
  updatePriceForMonth,
} from '../controllers/productPriceSchedule.controller.js';
import { authenticateToken, authorize } from '../middlewares/auth.js';

const router = express.Router();

router.get('/', getAllPriceSchedule);
router.get('/current', getCurrentPriceByBirthDate);
router.get('/month/:month_age', getPriceByMonth);
router.get('/day/:day_age', getPriceByDay);

router.use(authenticateToken);
router.use(authorize(['admin']));
router.put('/:month_age', updatePriceForMonth);

export default router;
