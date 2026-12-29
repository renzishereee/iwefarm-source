import { NotificationService } from '../services/NotificationService.js';
import { sendAndPersistToUser } from './notificationHelper.js';
import { User } from '../models/User.js';

export const sendNotification = async (notification, userId) => {
    try {
        const notificationTemplate = NotificationService.createNotificationTemplate('OTHER', {
            title: notification.title || '🔔 Thông báo',
            body: notification.body || '',
            type: notification.type,
            details: notification.details,
            data: notification.data
        });

        if (notificationTemplate) {
            await sendAndPersistToUser(userId, notificationTemplate, notification.data || {});
        }
    } catch (error) {
        console.error('Send other type notification error:', error);
    }
};

export const sendAdminStaffNotification = async (notification) => {
    try {
        const notificationTemplate = NotificationService.createNotificationTemplate('OTHER', {
            title: notification.title || '🔔 Thông báo',
            body: notification.body || '',
            type: notification.type,
            details: notification.details,
            data: notification.data
        });

        const adminStaffUsers = await User.findAll({
            where: {
                role: ['admin', 'staff'],
                is_active: true
            }
        });
        for (const user of adminStaffUsers) {
            await sendAndPersistToUser(user.id, notificationTemplate, notification.data || {});
        }
    } catch (error) {
        console.error('Send other type notification error:', error);
    }
};
