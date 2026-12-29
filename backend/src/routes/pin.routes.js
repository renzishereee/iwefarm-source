
import express from 'express';
import { PinController } from '../controllers/pin.controller.js';
import { authenticateToken } from '../middlewares/auth.js';
import { otpLimiter } from '../middlewares/rateLimiter.js';

const router = express.Router();

router.use(authenticateToken);
router.post('/forgot', PinController.requestResetPin);
router.post('/reset', PinController.resetPin);
router.post('/otp/request', otpLimiter, PinController.requestResetPinOtp);
router.post('/otp/reset', otpLimiter, PinController.resetPinByOtp);
router.get('/status', PinController.getPinStatus);

router.post('/setup', PinController.setupPin);

router.put('/change', PinController.changePin);

router.put('/toggle', PinController.togglePin);

router.post('/verify', PinController.verifyPin);

router.delete('/remove', PinController.removePin);

export default router;
