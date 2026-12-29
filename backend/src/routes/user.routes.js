
import express from 'express';
import {
  register,
  login,
  getProfile,
  updateProfile,
  uploadAvatar,
  getUsers,
  createUser,
  updateUser,
  deleteUser,
  restoreUser,
  getUsersByDeleted,
  getUsersByDeletedCount,
  sendPasswordResetOTP,
  verifyPasswordResetOTP,
  verifyEmailOTP,
  resendEmailVerification,
  getOTPStats,
  changePin,
  changePassword,
  setMyReferralCode,
  verifyPin,
  createSubUser,
  findUserByEmailorPhone,
  generateReferralQR,
  getInvitedUsers,
  getAllDownlineUsers,
  getMyInvitedFriends,
  registerWithPhone,
  loginWithPhone,
  loginWithPhonePassword,
  sendLoginOtp,
  loginWithSocial,
  deleteOwnAccount,
  logout,
  getUserDetail,
  getPermissionDefaults,
  updateLanguage,
  getMySignature,
  updateMySignature,
  deleteMySignature,

} from '../controllers/user.controller.js'
import { authenticateToken, authorize } from '../middlewares/auth.js'
import { loginLimiter, registerLimiter, otpLimiter } from '../middlewares/rateLimiter.js'
import upload from '../middlewares/MulterMiddleware.js';

const router = express.Router();

router.post('/register', registerLimiter, register)
router.post('/verify-email-otp', otpLimiter, verifyEmailOTP)
router.post('/login', loginLimiter, login)
router.post('/login-social', loginLimiter, loginWithSocial)

router.post('/send-login-otp', otpLimiter, sendLoginOtp)
router.post('/register-phone', registerLimiter, registerWithPhone)
router.post('/login-phone', registerLimiter, loginWithPhone)
router.post('/login-phone-password', loginLimiter, loginWithPhonePassword)


router.post('/send-password-reset-otp', otpLimiter, sendPasswordResetOTP)
router.post('/verify-password-reset-otp', otpLimiter, verifyPasswordResetOTP)
router.post('/resend-email-verification', otpLimiter, resendEmailVerification)

router.use(authenticateToken);

router.post('/profile/change-pin', changePin);
router.post('/profile/verify-pin', verifyPin);
router.post('/profile/change-password', changePassword);
router.post('/profile/referral-code', setMyReferralCode);

router.get('/search', authenticateToken, findUserByEmailorPhone)

router.get('/profile', getProfile)
router.get('/profile/invited-users', getInvitedUsers);
router.get('/profile/downline-users', getAllDownlineUsers);
router.get('/profile/invited-friends', getMyInvitedFriends);
router.put('/profile', upload.single('avatar'), updateProfile)
router.post('/profile/avatar', upload.single('avatar'), uploadAvatar)
router.get('/profile/referral-qr', generateReferralQR)
router.get('/profile/signature', getMySignature)
router.put('/profile/signature', updateMySignature)
router.delete('/profile/signature', deleteMySignature)
router.post('/profile/sub-user', createSubUser);
router.post('/logout', logout);
router.post('/language', updateLanguage);
router.delete('/profile', deleteOwnAccount);
router.get('/deleted/count', authorize(['admin']), getUsersByDeletedCount)
router.get('/deleted', authorize(['admin']), getUsersByDeleted)
router.get('/permissions/defaults', authorize(['admin']), getPermissionDefaults)
router.get('/', authorize(['admin']), getUsers)
router.post('/restore/:id', authorize(['admin']), restoreUser)
router.get('/otp-stats', authorize(['admin']), getOTPStats)
router.get('/:id', authorize(['admin']), getUserDetail)
router.post('/', authorize(['admin']), createUser)
router.put('/:id', authorize(['admin']), updateUser)
router.delete('/:id', authorize(['admin']), deleteUser)
export default router
  
