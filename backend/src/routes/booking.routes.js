import express from 'express';
import { authenticateToken, authorize } from '../middlewares/auth.js';
import {
  checkAvailability,
  createBooking,
  createResource,
  getBooking,
  getMyTimeWallet,
  listBookings,
  listReferralRewards,
  listPriceAdjustments,
  settlePriceAdjustment,
  listResources,
  rescheduleBooking,
  updateBookingStatus,
} from '../controllers/booking.controller.js';

const router = express.Router();
router.use(authenticateToken);

router.get('/resources', listResources);
router.post('/resources', authorize(['admin', 'staff', 'manager']), createResource);
router.get('/availability', checkAvailability);
router.get('/time-wallet', getMyTimeWallet);
router.get('/referral-rewards/admin', authorize(['admin']), listReferralRewards);
router.get('/price-adjustments/admin', authorize(['admin', 'staff', 'manager']), listPriceAdjustments);
router.patch('/price-adjustments/:id/settle', authorize(['admin', 'staff', 'manager']), settlePriceAdjustment);
router.get('/', listBookings);
router.post('/', createBooking);
router.get('/:id', getBooking);
router.post('/:id/reschedule', rescheduleBooking);
router.patch('/:id/status', updateBookingStatus);

export default router;
