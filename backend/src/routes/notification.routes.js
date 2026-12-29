import express from 'express';
import {
  registerFCMToken,
  removeFCMToken,
  sendNotificationToUser,
  sendNotificationToMultipleUsers,
  sendBroadcastNotification,
  getUserNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  getUnreadNotificationCount,
  deleteNotification,
  testNotification,
  getNotificationStats,
  getAdminNotifications
} from '../controllers/notification.controller.js';
import { authenticateToken, authorize } from '../middlewares/auth.js';

const router = express.Router();

router.use(authenticateToken);

router.post('/fcm-token', registerFCMToken);
router.delete('/fcm-token', removeFCMToken);

router.get('/', getUserNotifications);
router.get('/unread-count', getUnreadNotificationCount);
router.put('/:id/read', markNotificationAsRead);
router.put('/read-all', markAllNotificationsAsRead);
router.delete('/:id', deleteNotification);

router.post('/send-to-user', authorize(['admin']), sendNotificationToUser);
router.post('/send-to-users', authorize(['admin']), sendNotificationToMultipleUsers);
router.post('/broadcast', authorize(['admin']), sendBroadcastNotification);
router.get('/stats', authorize(['admin']), getNotificationStats);
router.get('/all', authorize(['admin']), getAdminNotifications);

if (process.env.NODE_ENV === 'development') {
  router.post('/test', testNotification);
}

export default router;