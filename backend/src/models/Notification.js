import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const Notification = sequelize.define('Notification', {
  id: {
    type: DataTypes.BIGINT.UNSIGNED,
    primaryKey: true,
    autoIncrement: true
  },
  user_id: {
    type: DataTypes.BIGINT.UNSIGNED,
    allowNull: false,
    comment: 'ID của user nhận thông báo'
  },
  title: {
    type: DataTypes.STRING(255),
    allowNull: false,
    comment: 'Tiêu đề thông báo'
  },
  body: {
    type: DataTypes.TEXT,
    allowNull: false,
    comment: 'Nội dung thông báo'
  },
  type: {
    type: DataTypes.ENUM(
      'ORDER_CREATED',
      'ORDER_PAID',
      'ORDER_CANCELLED',
      'COMMISSION_RECEIVED',
      'TRANSFER_PLANT',
      'WALLET_DEPOSIT',
      'WALLET_WITHDRAW',
      'RANK_UPGRADE',
      'SYSTEM_ANNOUNCEMENT',
      'PRODUCT_AVAILABLE',
      'REFERRAL_BONUS',
      'TRANSFER_SENT',
      'TRANSFER_RECEIVED',
      'HAS_NEW_BUYER',
      'WAITING_FOR_CONFIRMATION',
      'SELLER_CONFIRMED',
      'QR_PAYMENT_ORDER',
      'COMMISSION_LOG',
      'DOCUMENT_APPROVED',
      'DOCUMENT_REJECTED',
      'DOCUMENT_DELETED',
      'QUOTA_NEAR',
      'QUOTA_REACHED',
      'QUOTA_AT_RISK',
      'OTHER'
    ),
    allowNull: false,
    defaultValue: 'OTHER',
    comment: 'Loại thông báo'
  },
  data: {
    type: DataTypes.JSON,
    allowNull: true,
    comment: 'Data payload của thông báo (JSON)'
  },
  status: {
    type: DataTypes.ENUM('SENT', 'DELIVERED', 'FAILED'),
    allowNull: false,
    defaultValue: 'SENT',
    comment: 'Trạng thái gửi thông báo'
  },
  fcm_token: {
    type: DataTypes.TEXT,
    allowNull: true,
    comment: 'FCM token được sử dụng để gửi'
  },
  fcm_response: {
    type: DataTypes.JSON,
    allowNull: true,
    comment: 'Response từ FCM service'
  },
  is_read: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    comment: 'Đã đọc thông báo chưa'
  },
  read_at: {
    type: DataTypes.DATE,
    allowNull: true,
    comment: 'Thời gian đọc thông báo'
  },
  image_url: {
    type: DataTypes.STRING(1000),
    allowNull: true,
    comment: 'URL hình ảnh kèm theo thông báo'
  },
  action_url: {
    type: DataTypes.STRING(500),
    allowNull: true,
    comment: 'URL để điều hướng khi tap vào thông báo'
  },
  scheduled_at: {
    type: DataTypes.DATE,
    allowNull: true,
    comment: 'Thời gian đặt lịch gửi thông báo (nếu có)'
  },
  sent_at: {
    type: DataTypes.DATE,
    allowNull: true,
    comment: 'Thời gian thực tế gửi thông báo'
  },
  retry_count: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
    comment: 'Số lần retry khi gửi thất bại'
  },
  error_message: {
    type: DataTypes.TEXT,
    allowNull: true,
    comment: 'Thông báo lỗi nếu gửi thất bại'
  },
  created_at: {
    type: DataTypes.DATE,
    allowNull: false,
    defaultValue: DataTypes.NOW
  },
  updated_at: {
    type: DataTypes.DATE,
    allowNull: false,
    defaultValue: DataTypes.NOW
  }
}, {
  tableName: 'notifications',
  underscored: true,
  timestamps: false,
  indexes: [
    {
      fields: ['user_id']
    },
    {
      fields: ['type']
    },
    {
      fields: ['status']
    },
    {
      fields: ['is_read']
    },
    {
      fields: ['created_at']
    },
    {
      fields: ['user_id', 'is_read']
    },
    {
      fields: ['user_id', 'type']
    }
  ]
});

Notification.prototype.markAsRead = async function() {
  this.is_read = true;
  this.read_at = new Date();
  await this.save();
};

Notification.getUnreadCount = async function(userId) {
  return await this.count({
    where: {
      user_id: userId,
      is_read: false
    }
  });
};

Notification.markAllAsRead = async function(userId) {
  return await this.update(
    {
      is_read: true,
      read_at: new Date()
    },
    {
      where: {
        user_id: userId,
        is_read: false
      }
    }
  );
};

Notification.getUserNotifications = async function(userId, options = {}) {
  const {
    page = 1,
    limit = 20,
    type = null,
    unreadOnly = false
  } = options;

  const whereClause = {
    user_id: userId
  };

  if (type) {
    whereClause.type = type;
  }

  if (unreadOnly) {
    whereClause.is_read = false;
  }

  return await this.findAndCountAll({
    where: whereClause,
    order: [['id', 'DESC']],
    limit: parseInt(limit),
    offset: (parseInt(page) - 1) * parseInt(limit)
  });
};

export default Notification;