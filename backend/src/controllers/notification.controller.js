import { User, Notification } from '../models/index.js';
import NotificationService from '../services/NotificationService.js';
import { Op } from 'sequelize';
import { sequelize } from '../config/database.js';

const parsePositiveInt = (value) => {
  const number = Number(value);
  return Number.isInteger(number) && number > 0 ? number : null;
};

const parsePagination = (query, defaultLimit = 20) => {
  const page = parsePositiveInt(query.page) ?? 1;
  const limit = Math.min(parsePositiveInt(query.limit) ?? defaultLimit, 100);
  return { page, limit, offset: (page - 1) * limit };
};

export const registerFCMToken = async (req, res) => {
  try {
    const { fcm_token, language } = req.body;
    const userId = req.user.id;

    if (!fcm_token) {
      return res.status(400).json({
        success: false,
        message: 'FCM token là bắt buộc'
      });
    }

    await User.update(
      { fcm_token: null },
      { where: { fcm_token, id: { [Op.ne]: userId } } }
    );

    const updateData = { fcm_token };
    if (language === 'en' || language === 'vi') updateData.language = language;
    await User.update(updateData, { where: { id: userId } });

    res.json({
      success: true,
      message: 'Đăng ký FCM token thành công',
      data: {
        userId,
        fcm_token
      }
    });
  } catch (error) {
    console.error('Register FCM token error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi server khi đăng ký FCM token'
    });
  }
};

export const removeFCMToken = async (req, res) => {
  try {
    const userId = req.user.id;

    await User.update(
      { fcm_token: null },
      { where: { id: userId } }
    );

    res.json({
      success: true,
      message: 'Xóa FCM token thành công'
    });
  } catch (error) {
    console.error('Remove FCM token error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi server khi xóa FCM token'
    });
  }
};

export const sendNotificationToUser = async (req, res) => {
  try {
    const { user_id, title, body, type = 'OTHER', data = {}, image_url, action_url } = req.body;
    const payloadData = {
      ...(data && typeof data === 'object' ? data : {}),
      ...(action_url ? { action_url } : {}),
    };

    if (!user_id || !title || !body) {
      return res.status(400).json({
        success: false,
        message: 'user_id, title và body là bắt buộc'
      });
    }

    const notification = {
      title,
      body,
      ...(image_url && { imageUrl: image_url })
    };

    const result = await NotificationService.sendToUser(user_id, notification, payloadData);

    const notificationRecord = await Notification.create({
      user_id,
      title,
      body,
      type,
      data: payloadData,
      status: result.success ? 'DELIVERED' : 'FAILED',
      fcm_token: result.fcmToken,
      fcm_response: result,
      image_url,
      action_url,
      sent_at: new Date(),
      error_message: result.success ? null : result.error
    });

    res.json({
      success: true,
      message: result.success ? 'Gửi notification thành công' : 'Gửi notification thất bại',
      data: {
        notificationId: notificationRecord.id,
        result
      }
    });
  } catch (error) {
    console.error('Send notification error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi server khi gửi notification'
    });
  }
};

export const sendNotificationToMultipleUsers = async (req, res) => {
  try {
    const { user_ids, title, body, type = 'OTHER', data = {}, image_url, action_url } = req.body;
    const payloadData = {
      ...(data && typeof data === 'object' ? data : {}),
      ...(action_url ? { action_url } : {}),
    };

    if (!user_ids || !Array.isArray(user_ids) || user_ids.length === 0 || !title || !body) {
      return res.status(400).json({
        success: false,
        message: 'user_ids (array), title và body là bắt buộc'
      });
    }

    const notification = {
      title,
      body,
      ...(image_url && { imageUrl: image_url })
    };

    const result = await NotificationService.sendToUsers(user_ids, notification, payloadData);

    const notificationRecords = [];
    for (const userId of user_ids) {
      const userResult = result.responses?.find(r => r.userId === userId);
      
      const notificationRecord = await Notification.create({
        user_id: userId,
        title,
        body,
        type,
        data: payloadData,
        status: userResult?.success ? 'DELIVERED' : 'FAILED',
        fcm_token: userResult?.fcmToken,
        fcm_response: userResult,
        image_url,
        action_url,
        sent_at: new Date(),
        error_message: userResult?.success ? null : userResult?.error?.message
      });

      notificationRecords.push(notificationRecord);
    }

    res.json({
      success: true,
      message: `Gửi notification tới ${result.successCount}/${user_ids.length} người dùng thành công`,
      data: {
        successCount: result.successCount,
        failureCount: result.failureCount,
        notificationIds: notificationRecords.map(n => n.id),
        details: result.responses
      }
    });
  } catch (error) {
    console.error('Send notification to multiple users error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi server khi gửi notification'
    });
  }
};

export const sendBroadcastNotification = async (req, res) => {
  try {
    const { title, body, type = 'SYSTEM_ANNOUNCEMENT', data = {}, image_url, action_url } = req.body;
    const payloadData = {
      ...(data && typeof data === 'object' ? data : {}),
      ...(action_url ? { action_url } : {}),
    };

    if (!title || !body) {
      return res.status(400).json({
        success: false,
        message: 'title và body là bắt buộc'
      });
    }

    const users = await User.findAll({
      where: {
        fcm_token: { [Op.ne]: null },
        is_active: true
      },
      attributes: ['id', 'fcm_token', 'full_name']
    });

    if (users.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Không có user nào có FCM token'
      });
    }

    const userIds = users.map(user => user.id);

    const notification = {
      title,
      body,
      ...(image_url && { imageUrl: image_url })
    };

    const result = await NotificationService.sendToUsers(userIds, notification, payloadData);

    const notificationRecords = [];
    for (const user of users) {
      const userResult = result.responses?.find(r => r.userId === user.id);
      
      const notificationRecord = await Notification.create({
        user_id: user.id,
        title,
        body,
        type,
        data: payloadData,
        status: userResult?.success ? 'DELIVERED' : 'FAILED',
        fcm_token: user.fcm_token,
        fcm_response: userResult,
        image_url,
        action_url,
        sent_at: new Date(),
        error_message: userResult?.success ? null : userResult?.error?.message
      });

      notificationRecords.push(notificationRecord);
    }

    res.json({
      success: true,
      message: `Gửi broadcast notification tới ${result.successCount}/${users.length} người dùng thành công`,
      data: {
        totalUsers: users.length,
        successCount: result.successCount,
        failureCount: result.failureCount,
        notificationIds: notificationRecords.map(n => n.id)
      }
    });
  } catch (error) {
    console.error('Send broadcast notification error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi server khi gửi broadcast notification'
    });
  }
};

export const getUserNotifications = async (req, res) => {
  try {
    const userId = req.user.id;
    const { 
      type = null, 
      unread_only = false 
    } = req.query;
    const { page, limit } = parsePagination(req.query);

    const options = {
      page,
      limit,
      type,
      unreadOnly: unread_only === 'true'
    };

    const result = await Notification.getUserNotifications(userId, options);

    res.json({
      success: true,
      message: 'Lấy danh sách notification thành công',
      data: {
        notifications: result.rows,
        pagination: {
          currentPage: options.page,
          limit: options.limit,
          totalItems: result.count,
          totalPages: Math.ceil(result.count / options.limit)
        }
      }
    });
  } catch (error) {
    console.error('Get user notifications error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi server khi lấy danh sách notification'
    });
  }
};

export const markNotificationAsRead = async (req, res) => {
  try {
    const notificationId = parsePositiveInt(req.params.id);
    if (!notificationId) {
      return res.status(400).json({
        success: false,
        message: 'ID notification không hợp lệ'
      });
    }

    const userId = req.user.id;

    const notification = await Notification.findOne({
      where: {
        id: notificationId,
        user_id: userId
      }
    });

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy notification'
      });
    }

    await notification.markAsRead();

    res.json({
      success: true,
      message: 'Đánh dấu đã đọc thành công',
      data: {
        id: notification.id,
        is_read: notification.is_read,
        read_at: notification.read_at
      }
    });
  } catch (error) {
    console.error('Mark notification as read error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi server khi đánh dấu đã đọc'
    });
  }
};

export const markAllNotificationsAsRead = async (req, res) => {
  try {
    const userId = req.user.id;

    const result = await Notification.markAllAsRead(userId);

    res.json({
      success: true,
      message: 'Đánh dấu tất cả notification đã đọc thành công',
      data: {
        updatedCount: result[0]
      }
    });
  } catch (error) {
    console.error('Mark all notifications as read error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi server khi đánh dấu tất cả đã đọc'
    });
  }
};

export const getUnreadNotificationCount = async (req, res) => {
  try {
    const userId = req.user.id;

    const count = await Notification.getUnreadCount(userId);

    res.json({
      success: true,
      message: 'Lấy số lượng notification chưa đọc thành công',
      data: {
        unreadCount: count
      }
    });
  } catch (error) {
    console.error('Get unread notification count error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi server khi lấy số lượng notification chưa đọc'
    });
  }
};

export const deleteNotification = async (req, res) => {
  try {
    const notificationId = parsePositiveInt(req.params.id);
    if (!notificationId) {
      return res.status(400).json({
        success: false,
        message: 'ID notification không hợp lệ'
      });
    }

    const userId = req.user.id;

    const result = await Notification.destroy({
      where: {
        id: notificationId,
        user_id: userId
      }
    });

    if (result === 0) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy notification'
      });
    }

    res.json({
      success: true,
      message: 'Xóa notification thành công'
    });
  } catch (error) {
    console.error('Delete notification error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi server khi xóa notification'
    });
  }
};

export const testNotification = async (req, res) => {
  try {
    const userId = req.user.id;
    const { title = 'Test Notification', body = 'This is a test notification from Sam Ngoc Linh Farm' } = req.body;

    const notification = {
      title,
      body
    };

    const result = await NotificationService.sendToUser(userId, notification, {
      type: 'TEST',
      timestamp: new Date().toISOString()
    });

    const notificationRecord = await Notification.create({
      user_id: userId,
      title,
      body,
      type: 'OTHER',
      data: { type: 'TEST' },
      status: result.success ? 'DELIVERED' : 'FAILED',
      fcm_token: result.fcmToken,
      fcm_response: result,
      sent_at: new Date(),
      error_message: result.success ? null : result.error
    });

    res.json({
      success: true,
      message: 'Test notification đã được gửi',
      data: {
        notificationId: notificationRecord.id,
        result
      }
    });
  } catch (error) {
    console.error('Test notification error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi server khi gửi test notification'
    });
  }
};

export const getNotificationStats = async (req, res) => {
  try {
    const { from_date, to_date } = req.query;

    const whereClause = {};
    if (from_date && to_date) {
      whereClause.created_at = {
        [Op.between]: [new Date(from_date), new Date(to_date)]
      };
    }

    const totalNotifications = await Notification.count({ where: whereClause });
    const deliveredNotifications = await Notification.count({ 
      where: { ...whereClause, status: 'DELIVERED' } 
    });
    const failedNotifications = await Notification.count({ 
      where: { ...whereClause, status: 'FAILED' } 
    });
    const readNotifications = await Notification.count({ 
      where: { ...whereClause, is_read: true } 
    });

    const notificationsByType = await Notification.findAll({
      where: whereClause,
      attributes: [
        'type',
        [sequelize.fn('COUNT', sequelize.col('id')), 'count']
      ],
      group: ['type'],
      raw: true
    });

    const dailyStats = await Notification.findAll({
      where: {
        created_at: {
          [Op.gte]: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
        }
      },
      attributes: [
        [sequelize.fn('DATE', sequelize.col('created_at')), 'date'],
        [sequelize.fn('COUNT', sequelize.col('id')), 'count']
      ],
      group: [sequelize.fn('DATE', sequelize.col('created_at'))],
      order: [[sequelize.fn('DATE', sequelize.col('created_at')), 'ASC']],
      raw: true
    });

    res.json({
      success: true,
      message: 'Lấy thống kê notification thành công',
      data: {
        summary: {
          total: totalNotifications,
          delivered: deliveredNotifications,
          failed: failedNotifications,
          read: readNotifications,
          deliveryRate: totalNotifications > 0 ? (deliveredNotifications / totalNotifications * 100).toFixed(2) : 0,
          readRate: deliveredNotifications > 0 ? (readNotifications / deliveredNotifications * 100).toFixed(2) : 0
        },
        byType: notificationsByType,
        daily: dailyStats
      }
    });
  } catch (error) {
    console.error('Get notification stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi server khi lấy thống kê notification'
    });
  }
};

export const getAdminNotifications = async (req, res) => {
  try {
    if (!req.user || req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Bạn không có quyền truy cập.' });
    }

    const { type, search } = req.query;
    const { page, limit, offset } = parsePagination(req.query);
    const whereClause = {};

    whereClause[Op.or] = [
      { user_id: req.user.id },
      { type: 'SYSTEM_ANNOUNCEMENT' }
    ];

    if (type) whereClause.type = type;
    if (search) {
      whereClause[Op.or].push({ title: { [Op.like]: `%${search}%` } });
      whereClause[Op.or].push({ body: { [Op.like]: `%${search}%` } });
    }

    const result = await Notification.findAndCountAll({
      where: whereClause,
      order: [['id', 'DESC']],
      limit,
      offset
    });

    res.json({
      success: true,
      message: 'Lấy danh sách thông báo cho admin thành công',
      data: {
        notifications: result.rows,
        pagination: {
          currentPage: page,
          limit,
          totalItems: result.count,
          totalPages: Math.ceil(result.count / limit)
        }
      }
    });
  } catch (error) {
    console.error('Get admin notifications error:', error);
    res.status(500).json({ success: false, message: 'Lỗi server khi lấy danh sách thông báo cho admin' });
  }
};
