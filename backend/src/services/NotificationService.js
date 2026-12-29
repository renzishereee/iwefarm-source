import { getMessaging, isFirebaseConfigured } from '../config/firebase.js';
import { User } from '../models/index.js';
import { Op } from 'sequelize';

class NotificationService {
  constructor() {
    this.messaging = null;
    this.isInitialized = false;
    this.init();
  }

  init() {
    try {
      if (isFirebaseConfigured()) {
        this.messaging = getMessaging();
        this.isInitialized = !!this.messaging;
        if (this.isInitialized) {
          console.log('✅ NotificationService initialized successfully');
        } else {
          console.warn('⚠️ NotificationService: Firebase not properly configured');
        }
      } else {
        console.warn('⚠️ NotificationService: Firebase configuration missing');
      }
    } catch (error) {
      console.error('❌ NotificationService initialization error:', error.message);
      this.isInitialized = false;
    }
  }

  isReady() {
    return this.isInitialized && this.messaging;
  }

  async sendToDevice(fcmToken, notification, data = {}) {
    if (!this.isReady()) {
      console.warn('NotificationService is not ready');
      return {
        success: false,
        error: 'NotificationService is not ready'
      };
    }

    try {
      const message = {
        token: fcmToken,
        notification: {
          title: notification.title,
          body: notification.body,
          ...(notification.imageUrl && { imageUrl: notification.imageUrl })
        },
        data: Object.fromEntries(
          Object.entries({
            ...data,
            title: notification.title,
            body: notification.body,
            full_body: notification.body,
            timestamp: Date.now()
          }).map(([k, v]) => [k, String(v)])
        ),
        android: {
          notification: {
            channelId: 'sam_ngoc_linh_notifications',
            priority: 'high',
            defaultSound: true,
            ...(notification.icon && { icon: notification.icon })
          }
        },
        apns: {
          payload: {
            aps: {
              sound: 'default',
              badge: 1
            }
          }
        }
      };

      const response = await this.messaging.send(message);
      console.log('Notification sent successfully:', response);
      
      return {
        success: true,
        messageId: response,
        fcmToken
      };
    } catch (error) {
      console.error('Send notification error:', error.message);
      
      let errorType = 'unknown';
      if (error.code === 'messaging/registration-token-not-registered' ||
          error.code === 'messaging/invalid-registration-token') {
        errorType = 'invalid_token';
      } else if (error.code === 'messaging/message-rate-exceeded') {
        errorType = 'rate_limit';
      }

      return {
        success: false,
        error: error.message,
        errorType,
        fcmToken
      };
    }
  }

  async sendToMultipleDevices(fcmTokens, notification, data = {}) {
    if (!this.isReady()) {
      console.warn('NotificationService is not ready');
      return {
        success: false,
        error: 'NotificationService is not ready'
      };
    }

    if (!fcmTokens || fcmTokens.length === 0) {
      return {
        success: false,
        error: 'No FCM tokens provided'
      };
    }

    try {
      const message = {
        notification: {
          title: notification.title,
          body: notification.body,
          ...(notification.imageUrl && { imageUrl: notification.imageUrl })
        },
        data: Object.fromEntries(
          Object.entries({
            ...data,
            title: notification.title,
            body: notification.body,
            full_body: notification.body,
            timestamp: Date.now()
          }).map(([k, v]) => [k, String(v)])
        ),
        tokens: fcmTokens,
        android: {
          notification: {
            channelId: 'sam_ngoc_linh_notifications',
            priority: 'high',
            defaultSound: true,
            ...(notification.icon && { icon: notification.icon })
          }
        },
        apns: {
          payload: {
            aps: {
              sound: 'default',
              badge: 1
            }
          }
        }
      };

      const response = await this.messaging.sendEachForMulticast(message);

      const results = {
        success: true,
        successCount: response.successCount,
        failureCount: response.failureCount,
        responses: response.responses.map((resp, index) => ({
          fcmToken: fcmTokens[index],
          success: resp.success,
          messageId: resp.messageId,
          error: resp.error ? {
            code: resp.error.code,
            message: resp.error.message
          } : null
        }))
      };

      const failedTokens = results.responses
        .filter(r => !r.success && (
          r.error?.code === 'messaging/registration-token-not-registered' ||
          r.error?.code === 'messaging/invalid-registration-token'
        ))
        .map(r => r.fcmToken);

      if (failedTokens.length > 0) {
        console.warn('Invalid FCM tokens detected:', failedTokens);
        await this.cleanupInvalidTokens(failedTokens);
      }

      return results;
    } catch (error) {
      console.error('Send multicast notification error:', error.message);
      return {
        success: false,
        error: error.message
      };
    }
  }

  async sendToUser(userId, notification, data = {}) {
    try {
      const user = await User.findByPk(userId, {
        attributes: ['id', 'fcm_token', 'full_name', 'email']
      });

      if (!user) {
        return {
          success: false,
          error: 'User not found'
        };
      }

      if (!user.fcm_token) {
        return {
          success: false,
          error: 'User has no FCM token registered'
        };
      }

      return await this.sendToDevice(user.fcm_token, notification, {
        ...data,
        userId: userId.toString()
      });
    } catch (error) {
      console.error('Send to user error:', error.message);
      return {
        success: false,
        error: error.message
      };
    }
  }

  async sendToUsers(userIds, notification, data = {}) {
    try {
      const users = await User.findAll({
        where: {
          id: userIds,
          fcm_token: { [Op.ne]: null }
        },
        attributes: ['id', 'fcm_token', 'full_name']
      });

      if (users.length === 0) {
        return {
          success: false,
          error: 'No users with FCM tokens found'
        };
      }

      const fcmTokens = users.map(user => user.fcm_token);
      const results = await this.sendToMultipleDevices(fcmTokens, notification, data);

      if (results.success && results.responses) {
        results.responses = results.responses.map((response, index) => ({
          ...response,
          userId: users[index].id,
          userName: users[index].full_name
        }));
      }

      return results;
    } catch (error) {
      console.error('Send to users error:', error.message);
      return {
        success: false,
        error: error.message
      };
    }
  }

  async cleanupInvalidTokens(invalidTokens) {
    try {
      if (invalidTokens.length === 0) return;

      await User.update(
        { fcm_token: null },
        {
          where: {
            fcm_token: invalidTokens
          }
        }
      );

      console.log(`Cleaned up ${invalidTokens.length} invalid FCM tokens`);
    } catch (error) {
      console.error('Cleanup invalid tokens error:', error.message);
    }
  }

  static createNotificationTemplate(type, data = {}) {
    const detail = (label, value) => (
      value === undefined || value === null || value === '' ? null : { label, value: String(value) }
    );
    const details = (...items) => items.filter(Boolean);
    const orderItems = Array.isArray(data.orderItems) ? data.orderItems : [];
    const itemSummary = data.itemSummary || (() => {
      const agg = new Map();
      for (const item of orderItems) {
        const name = item.productName || item.name || item.productCode || item.productId || 'Sản phẩm';
        agg.set(name, (agg.get(name) || 0) + (Number(item.quantity) || 1));
      }
      return [...agg.entries()].map(([name, qty]) => `${name} x${qty}`).join('; ');
    })();
    const itemSummaryEn = data.itemSummaryEn || (() => {
      const agg = new Map();
      for (const item of orderItems) {
        const name = item.productNameEn || item.productName || item.name || item.productCode || item.productId || 'Product';
        agg.set(name, (agg.get(name) || 0) + (Number(item.quantity) || 1));
      }
      return [...agg.entries()].map(([name, qty]) => `${name} x${qty}`).join('; ');
    })();
    const customerSummary = data.customerName || data.customerEmail || data.customerPhone || data.customerId;

    const templates = {
      ORDER_CREATED: {
        title: '🛒 Đơn hàng mới',
        body: `Đơn hàng #${data.orderNo}${customerSummary ? ` của ${customerSummary}` : ''} đã được tạo thành công${itemSummary ? `. Sản phẩm: ${itemSummary}` : ''}. Tổng tiền ${data.totalAmount}`,
        data: {
          type: 'ORDER_CREATED',
          orderId: data.orderId,
          orderNo: data.orderNo,
          amount: data.totalAmount,
          customerName: data.customerName,
          customerPhone: data.customerPhone,
          customerEmail: data.customerEmail,
          itemSummary,
          itemSummaryEn,
          orderItems,
          details: details(
            detail('Đơn hàng', `#${data.orderNo}`),
            detail('Khách hàng', customerSummary),
            detail('Sản phẩm', itemSummary),
            detail('Giá trị', data.totalAmount),
            detail('Trạng thái', data.statusText)
          )
        }
      },
      ORDER_PAID: {
        title: '💳 Thanh toán thành công',
        body: `Đơn hàng #${data.orderNo}${itemSummary ? ` (${itemSummary})` : ''} đã được thanh toán thành công${data.totalAmount ? ` với giá trị ${data.totalAmount}` : ''}. Chúng tôi sẽ xử lý đơn hàng của bạn sớm nhất.`,
        data: {
          type: 'ORDER_PAID',
          orderId: data.orderId,
          orderNo: data.orderNo,
          amount: data.totalAmount,
          itemSummary,
          itemSummaryEn,
          orderItems,
          details: details(
            detail('Đơn hàng', `#${data.orderNo}`),
            detail('Sản phẩm', itemSummary),
            detail('Giá trị', data.totalAmount)
          )
        }
      },
      ORDER_PAID_ADMIN: {
        title: '💰 Khách đã thanh toán đơn hàng',
        body: `Đơn hàng #${data.orderNo}${customerSummary ? ` của ${customerSummary}` : ''}${itemSummary ? ` gồm ${itemSummary}` : ''} đã được thanh toán${data.paymentMethodText ? ` qua ${data.paymentMethodText}` : ''} với giá trị ${data.totalAmount}`,
        data: {
          type: 'ORDER_PAID_ADMIN',
          orderId: data.orderId,
          orderNo: data.orderNo,
          amount: data.totalAmount,
          customerName: data.customerName,
          customerPhone: data.customerPhone,
          customerEmail: data.customerEmail,
          paymentMethodText: data.paymentMethodText,
          itemSummary,
          itemSummaryEn,
          orderItems,
          details: details(
            detail('Đơn hàng', `#${data.orderNo}`),
            detail('Khách hàng', customerSummary),
            detail('Sản phẩm', itemSummary),
            detail('Thanh toán', data.paymentMethodText),
            detail('Giá trị', data.totalAmount)
          )
        }
      },
      ORDER_CANCELLED: {
        title: '❌ Đơn hàng bị hủy',
        body: `Đơn hàng #${data.orderNo} đã bị hủy. ${data.reason || ''}`,
        data: {
          type: 'ORDER_CANCELLED',
          orderId: data.orderId,
          orderNo: data.orderNo,
          details: details(detail('Đơn hàng', `#${data.orderNo}`), detail('Lý do', data.reason))
        }
      },
      COMMISSION_RECEIVED: {
        title: '💰 Khuyến mãi mới',
        body: `Bạn nhận được ${data.commissionLabel || 'khuyến mãi'} ${data.amount}${data.orderNo ? ` từ đơn hàng #${data.orderNo}` : ''}${data.productName ? ` cho ${data.productName}` : ''}`,
        data: {
          type: 'COMMISSION_RECEIVED',
          amount: data.amount,
          orderId: data.orderId,
          orderNo: data.orderNo,
          fromUserId: data.fromUserId,
          fromUserName: data.fromUserName,
          toUserId: data.toUserId,
          toUserName: data.toUserName,
          productName: data.productName, productNameEn: data.productNameEn,
          commissionLabel: data.commissionLabel,
          details: details(
            detail('Khuyến mại', data.commissionLabel || data.amount),
            detail('Từ', data.fromUserName || data.fromUserId),
            detail('Tới', data.toUserName || data.toUserId),
            detail('Sản phẩm', data.productName),
            detail('Đơn hàng', data.orderNo ? `#${data.orderNo}` : data.orderId ? `#${data.orderId}` : null),
            detail('Giao dịch', data.transactionId ? `#${data.transactionId}` : null),
            detail('Giá trị', data.amount),
            detail('Giá trị đơn hàng', data.totalOrderAmount)
          )
        }
      },
      COMMISSION_DIRECT: {
        title: '💰 Khuyến mãi trực tiếp',
        body: `Bạn nhận được khuyến mãi trực tiếp ${data.amount}${data.fromUserName ? ` từ ${data.fromUserName}` : ''}${data.productName ? ` cho ${data.productName}` : ''}`,
        data: {
          type: 'COMMISSION_RECEIVED',
          amount: data.amount,
          transactionId: data.transactionId,
          orderId: data.orderId,
          orderNo: data.orderNo,
          fromUserId: data.fromUserId,
          fromUserName: data.fromUserName,
          toUserId: data.toUserId,
          toUserName: data.toUserName,
          productName: data.productName, productNameEn: data.productNameEn,
          commissionLabel: data.commissionLabel || 'Khuyến mại trực tiếp',
          details: details(
            detail('Khuyến mại', data.commissionLabel || 'Khuyến mại trực tiếp'),
            detail('Từ', data.fromUserName || data.fromUserId),
            detail('Tới', data.toUserName || data.toUserId),
            detail('Sản phẩm', data.productName),
            detail('Đơn hàng', data.orderNo ? `#${data.orderNo}` : data.orderId ? `#${data.orderId}` : null),
            detail('Giao dịch', data.transactionId ? `#${data.transactionId}` : null),
            detail('Giá trị', data.amount),
            detail('Giá trị đơn hàng', data.totalOrderAmount)
          )
        }
      },
      COMMISSION_FN: {
        title: `💰 ${data.commissionLabel || 'Hoa hồng nhận được'}`,
        body: `Bạn nhận được ${data.commissionLabel || 'hoa hồng'} ${data.amount}${data.fromUserName ? ` từ ${data.fromUserName}` : ''}${data.productName ? ` cho ${data.productName}` : ''}`,
        data: {
          type: 'COMMISSION_RECEIVED',
          amount: data.amount,
          transactionId: data.transactionId,
          orderId: data.orderId,
          orderNo: data.orderNo,
          fromUserId: data.fromUserId,
          fromUserName: data.fromUserName,
          toUserId: data.toUserId,
          toUserName: data.toUserName,
          productName: data.productName, productNameEn: data.productNameEn,
          commissionLabel: data.commissionLabel,
          details: details(
            detail('Khuyến mại', data.commissionLabel || data.amount),
            detail('Tuyến', data.level ? `F${data.level}` : null),
            detail('Từ', data.fromUserName || data.fromUserId),
            detail('Tới', data.toUserName || data.toUserId),
            detail('Sản phẩm', data.productName),
            detail('Đơn hàng', data.orderNo ? `#${data.orderNo}` : data.orderId ? `#${data.orderId}` : null),
            detail('Giao dịch', data.transactionId ? `#${data.transactionId}` : null),
            detail('Giá trị', data.amount),
            detail('Giá trị đơn hàng', data.totalOrderAmount)
          )
        }
      },
      COMMISSION_VIP: {
        title: '👑 Khuyến mãi giới thiệu',
        body: `Bạn nhận được khuyến mãi giới thiệu F${data.n} ${data.amount} từ tuyến dưới`,
        data: {
          type: 'COMMISSION_RECEIVED',
          amount: data.amount,
          level: data.level,
          transactionId: data.transactionId,
          details: details(
            detail('Khuyến mại', data.amount),
            detail('Tuyến', data.n ? `F${data.n}` : data.level),
            detail('Giao dịch', data.transactionId ? `#${data.transactionId}` : null)
          )
        }
      },
      WALLET_DEPOSIT: {
        title: '💳 Nạp tiền thành công',
        body: `Bạn đã nạp thành công ${data.amount} vào ví`,
        data: {
          type: 'WALLET_DEPOSIT',
          amount: data.amount,
          transactionId: data.transactionId,
          details: details(detail('Giá trị', data.amount), detail('Giao dịch', data.transactionId ? `#${data.transactionId}` : null))
        }
      },
      TRANSFER_SENT: {
        title: '💸 Chuyển điểm thành công',
        body: `Bạn đã chuyển ${data.amount} cho ${data.toUserName} (ID: ${data.toUserId})`,
        data: {
          type: 'TRANSFER_SENT',
          amount: data.amount,
          toUserId: data.toUserId,
          toUserName: data.toUserName,
          transactionId: data.transactionId,
          message: data.message || null,
          details: details(
            detail('Từ', data.fromUserName),
            detail('Tới', data.toUserName || data.toUserId),
            detail('Giá trị', data.amount),
            detail('Lời nhắn', data.message || null),
            detail('Giao dịch', data.transactionId ? `#${data.transactionId}` : null)
          )
        }
      },
      TRANSFER_RECEIVED: {
        title: '💰 Nhận điểm',
        body: data.message
          ? `Bạn nhận được ${data.amount} từ ${data.fromUserName}: "${data.message}"`
          : `Bạn nhận được ${data.amount} từ ${data.fromUserName} (ID: ${data.fromUserId})`,
        data: {
          type: 'TRANSFER_RECEIVED',
          amount: data.amount,
          fromUserId: data.fromUserId,
          fromUserName: data.fromUserName,
          transactionId: data.transactionId,
          message: data.message || null,
          details: details(
            detail('Từ', data.fromUserName || data.fromUserId),
            detail('Tới', data.toUserName),
            detail('Giá trị', data.amount),
            detail('Lời nhắn', data.message || null),
            detail('Giao dịch', data.transactionId ? `#${data.transactionId}` : null)
          )
        }
      },
      TRANSFER_TRANSACTION_SENT: {
        title: '💸 Bạn đã nhận được cây sau khi thanh toán mua cây từ Sàn Ký Gửi',
        body: `Bạn đã chuyển ${data.amount} cho ${data.toUserName}, thanh toán lệnh mua cây #${data.productName}`,
        data: {
          type: 'TRANSFER_SENT',
          amount: data.amount,
          toUserId: data.toUserId,
          toUserName: data.toUserName,
          productName: data.productName, productNameEn: data.productNameEn,
          transactionId: data.transactionId,
          details: details(
            detail('Từ', data.fromUserName || data.fromUserId),
            detail('Tới', data.toUserName || data.toUserId),
            detail('Sản phẩm/Cây', data.productName),
            detail('Giá trị', data.amount),
            detail('Giao dịch', data.transactionId ? `#${data.transactionId}` : null)
          )
        }
      },
      TRANSFER_TRANSACTION_RECEIVED: {
        title: '💰 Nhận điểm từ lệnh bán cây tại Sàn Ký Gửi',
        body: `Bạn nhận được ${data.amount} từ ${data.fromUserName} cho lệnh bán cây #${data.productName}`,
        data: {
          type: 'TRANSFER_RECEIVED',
          amount: data.amount,
          fromUserId: data.fromUserId,
          fromUserName: data.fromUserName,
          productName: data.productName, productNameEn: data.productNameEn,
          transactionId: data.transactionId,
          details: details(
            detail('Từ', data.fromUserName || data.fromUserId),
            detail('Tới', data.toUserName || data.toUserId),
            detail('Sản phẩm/Cây', data.productName),
            detail('Giá trị', data.amount),
            detail('Giao dịch', data.transactionId ? `#${data.transactionId}` : null)
          )
        }
      },
      TRANSFER_PLANT: {
        title: '🌱 Chuyển cây thành công',
        body: `Bạn đã chuyển ${data.count} cây${data.productSummary ? ` (${data.productSummary})` : ''} cho ${data.toUserName}`,
        data: {
          type: 'TRANSFER_PLANT',
          toUserId: data.toUserId,
          toUserName: data.toUserName,
          count: data.count,
          productSummary: data.productSummary,
          details: details(
            detail('Tới', data.toUserName || data.toUserId),
            detail('Cây', data.productSummary),
            detail('Số cây', data.count)
          )
        }
      },
      RECEIVER_PLANT: {
        title: '🌱 Chuyển cây thành công',
        body: `Bạn đã nhận ${data.count} cây${data.productSummary ? ` (${data.productSummary})` : ''} từ ${data.fromUserName}`,
        data: {
          type: 'TRANSFER_PLANT',
          fromUserId: data.fromUserId,
          fromUserName: data.fromUserName,
          count: data.count,
          productSummary: data.productSummary,
          details: details(
            detail('Từ', data.fromUserName || data.fromUserId),
            detail('Cây', data.productSummary),
            detail('Số cây', data.count)
          )
        }
      },
      RANK_UPGRADE: {
        title: '🏆 Thăng hạng',
        body: `Chúc mừng! Bạn đã thăng hạng lên ${data.rankName}`,
        data: {
          type: 'RANK_UPGRADE',
          rankId: data.rankId,
          rankName: data.rankName
        }
      },
      SYSTEM_ANNOUNCEMENT: {
        title: data.title || '📢 Thông báo hệ thống',
        body: data.message,
        data: {
          type: 'SYSTEM_ANNOUNCEMENT',
          announcementId: data.announcementId
        }
      },
      HAS_NEW_BUYER: {
        title: `👀 ${data.buyerName} mua cây của bạn trên sàn Ký Gửi`,
        body: `Sản phẩm "${data.productName}" của bạn có người mua ${data.buyerName}${data.amount ? ` với giá trị ${data.amount}` : ''}, thanh toán bằng ${data.paymentMethod}.`,
        data: {
          type: 'HAS_NEW_BUYER',
          buyerName: data.buyerName,
          sellerName: data.sellerName,
          productName: data.productName, productNameEn: data.productNameEn,
          paymentMethod: data.paymentMethod,
          amount: data.amount,
          details: details(
            detail('Người mua', data.buyerName),
            detail('Người bán', data.sellerName),
            detail('Sản phẩm/Cây', data.productName),
            detail('Giá trị', data.amount),
            detail('Thanh toán', data.paymentMethod)
          )
        }
      },
      WAITING_FOR_CONFIRMATION: {
        title: `⏳ Người mua ${data.buyerName} nói rằng họ đã chuyển tiền, chờ bạn xác nhận`,
        body: `Cây #${data.productName}${data.amount ? ` giá trị ${data.amount}` : ''} đang chờ bạn xác nhận đã nhận được tiền từ ${data.buyerName}.`,
        data: {
          type: 'WAITING_FOR_CONFIRMATION',
          buyerName: data.buyerName,
          sellerName: data.sellerName,
          productName: data.productName, productNameEn: data.productNameEn,
          amount: data.amount,
          details: details(
            detail('Người mua', data.buyerName),
            detail('Người bán', data.sellerName),
            detail('Sản phẩm/Cây', data.productName),
            detail('Giá trị', data.amount)
          )
        }
      },
      SELLER_CONFIRMED: {
        title: '✅ Người bán đã xác nhận',
        body: `${data.sellerName ? `Người bán ${data.sellerName}` : 'Người bán'} đã xác nhận bạn đã chuyển tiền${data.amount ? ` ${data.amount}` : ''}. Cây #${data.productName} đã thuộc về bạn.`,
        data: {
          type: 'SELLER_CONFIRMED',
          sellerName: data.sellerName,
          productName: data.productName, productNameEn: data.productNameEn,
          amount: data.amount,
          details: details(
            detail('Người bán', data.sellerName),
            detail('Sản phẩm/Cây', data.productName),
            detail('Giá trị', data.amount)
          )
        }
      },
      BOOKING_CREATED: {
        title: '📅 Booking mới',
        body: `Booking #${data.bookingNo || data.bookingId} đã được tạo${data.branchName ? ` tại ${data.branchName}` : ''}.`,
        data: {
          type: 'BOOKING_CREATED',
          bookingId: data.bookingId,
          bookingNo: data.bookingNo,
          branchId: data.branchId,
          action_url: data.action_url || 'iwefarm://bookings',
        },
      },
      BOOKING_CONFIRMED: {
        title: '✅ Booking đã xác nhận',
        body: `Booking #${data.bookingNo || data.bookingId} đã được chi nhánh xác nhận.`,
        data: {
          type: 'BOOKING_CONFIRMED',
          bookingId: data.bookingId,
          bookingNo: data.bookingNo,
          branchId: data.branchId,
          action_url: data.action_url || 'iwefarm://bookings',
        },
      },
      BOOKING_RESCHEDULED: {
        title: '🕒 Booking đã đổi giờ',
        body: `Booking #${data.bookingNo || data.bookingId} đã được chuyển sang khung giờ mới.`,
        data: {
          type: 'BOOKING_RESCHEDULED',
          bookingId: data.bookingId,
          bookingNo: data.bookingNo,
          action_url: data.action_url || 'iwefarm://bookings',
        },
      },
      BOOKING_CANCELLED: {
        title: '❌ Booking đã hủy',
        body: `Booking #${data.bookingNo || data.bookingId} đã được hủy.`,
        data: {
          type: 'BOOKING_CANCELLED',
          bookingId: data.bookingId,
          bookingNo: data.bookingNo,
          action_url: data.action_url || 'iwefarm://bookings',
        },
      },
      BOOKING_COMPLETED: {
        title: '✅ Booking hoàn tất',
        body: `Booking #${data.bookingNo || data.bookingId} đã hoàn tất. Bạn có thể đánh giá chi nhánh.`,
        data: {
          type: 'BOOKING_COMPLETED',
          bookingId: data.bookingId,
          bookingNo: data.bookingNo,
          branchId: data.branchId,
          action_url: data.action_url || 'iwefarm://bookings',
        },
      },
      QR_PAYMENT_ORDER: {
        title: '🛒 Đơn hàng mới thanh toán online',
        body: `Đơn hàng #${data.orderNo}${customerSummary ? ` của ${customerSummary}` : ''}${itemSummary ? ` gồm ${itemSummary}` : ''} đã được tạo với tổng tiền ${data.totalAmount} và đang chờ thanh toán online`,
        data: {
          type: 'QR_PAYMENT_ORDER',
          orderId: data.orderId,
          orderNo: data.orderNo,
          amount: data.totalAmount,
          customerName: data.customerName,
          customerPhone: data.customerPhone,
          customerEmail: data.customerEmail,
          itemSummary,
          itemSummaryEn,
          orderItems,
          details: details(
            detail('Đơn hàng', `#${data.orderNo}`),
            detail('Khách hàng', customerSummary),
            detail('Sản phẩm', itemSummary),
            detail('Giá trị', data.totalAmount)
          )
        }
      },

      OTHER: {
        title: data.title || '🔔 Thông báo',
        body: data.body || '',
        data: {
          ...(data.data && typeof data.data === 'object' ? data.data : {}),
          type: data.type || data.data?.type || 'OTHER',
          details: Array.isArray(data.details) ? data.details : undefined
        }
      }

    };

    return templates[type] || null;
  }

  static localizeNotificationData(data, lang) {
    if (lang !== 'en' || !data || typeof data !== 'object') return null;
    const type = data.type;
    const amount = data.amount;
    const orderNo = data.orderNo;

    const LABELS = {
      'Đơn hàng': 'Order', 'Khách hàng': 'Customer', 'Sản phẩm': 'Product',
      'Giá trị': 'Value', 'Trạng thái': 'Status', 'Lý do': 'Reason',
      'Khuyến mại': 'Bonus', 'Từ': 'From', 'Tới': 'To', 'Giao dịch': 'Transaction',
      'Giá trị đơn hàng': 'Order value', 'Tuyến': 'Tier', 'Lời nhắn': 'Message',
      'Sản phẩm/Cây': 'Product/Plant', 'Cây': 'Plant', 'Số cây': 'Plant count',
      'Người mua': 'Buyer', 'Người bán': 'Seller', 'Thanh toán': 'Payment',
    };
    const STATUS = {
      'Chờ xử lý': 'Pending', 'Đã thanh toán': 'Paid', 'Đã hủy': 'Cancelled',
      'Hoàn thành': 'Completed', 'Đang xử lý': 'Processing', 'Đã hoàn tiền': 'Refunded',
    };
    const enProduct = data.itemSummaryEn || data.productSummaryEn || data.productNameEn || null;
    const PRODUCT_LABELS = new Set(['Sản phẩm', 'Sản phẩm/Cây', 'Cây']);
    const localizeDetails = (arr) => Array.isArray(arr)
      ? arr.map((d) => ({
          label: LABELS[d.label] || d.label,
          value: (enProduct && PRODUCT_LABELS.has(d.label)) ? enProduct : (STATUS[d.value] || d.value),
        }))
      : arr;

    const TITLES = {
      ORDER_CREATED: '🛒 New order',
      ORDER_PAID: '💳 Payment successful',
      ORDER_PAID_ADMIN: '💰 Customer paid an order',
      ORDER_CANCELLED: '❌ Order cancelled',
      COMMISSION_RECEIVED: '💰 New bonus',
      WALLET_DEPOSIT: '💳 Top-up successful',
      TRANSFER_SENT: '💸 Points transferred',
      TRANSFER_RECEIVED: '💰 Points received',
      TRANSFER_PLANT: '🌱 Plant transfer',
      RANK_UPGRADE: '🏆 Rank upgraded',
      HAS_NEW_BUYER: '👀 New buyer for your plant',
      WAITING_FOR_CONFIRMATION: '⏳ Awaiting your confirmation',
      SELLER_CONFIRMED: '✅ Seller confirmed',
      QR_PAYMENT_ORDER: '🛒 New online-payment order',
    };

    let body = null;
    switch (type) {
      case 'ORDER_CREATED':
        body = `Order #${orderNo}${data.customerName ? ` of ${data.customerName}` : ''} created successfully${data.itemSummary ? `. Products: ${data.itemSummaryEn || data.itemSummary}` : ''}. Total ${amount}`;
        break;
      case 'QR_PAYMENT_ORDER':
        body = `Order #${orderNo}${data.customerName ? ` of ${data.customerName}` : ''}${data.itemSummary ? ` with ${data.itemSummaryEn || data.itemSummary}` : ''} created with a total of ${amount}, awaiting online payment`;
        break;
      case 'ORDER_PAID':
        body = `Order #${orderNo}${data.itemSummary ? ` (${data.itemSummaryEn || data.itemSummary})` : ''} paid successfully${amount ? ` — value ${amount}` : ''}. We'll process your order soon.`;
        break;
      case 'ORDER_PAID_ADMIN':
        body = `Order #${orderNo}${data.customerName ? ` of ${data.customerName}` : ''}${data.itemSummary ? ` with ${data.itemSummaryEn || data.itemSummary}` : ''} has been paid${data.paymentMethodText ? ` via ${data.paymentMethodText}` : ''} — value ${amount}`;
        break;
      case 'ORDER_CANCELLED':
        body = `Order #${orderNo} has been cancelled.`;
        break;
      case 'COMMISSION_RECEIVED':
        body = `You received a bonus ${amount}${orderNo ? ` from order #${orderNo}` : ''}${data.productName ? ` for ${data.productNameEn || data.productName}` : ''}`;
        break;
      case 'WALLET_DEPOSIT':
        body = `You topped up ${amount} to your wallet`;
        break;
      case 'TRANSFER_SENT':
        body = `You transferred ${amount} to ${data.toUserName || data.toUserId}${data.productName ? ` for plant #${data.productName}` : ''}`;
        break;
      case 'TRANSFER_RECEIVED':
        body = data.message
          ? `You received ${amount} from ${data.fromUserName}: "${data.message}"`
          : `You received ${amount} from ${data.fromUserName || data.fromUserId}${data.productName ? ` for plant #${data.productName}` : ''}`;
        break;
      case 'TRANSFER_PLANT':
        body = data.toUserName
          ? `You transferred ${data.count} plant(s)${data.productSummary ? ` (${data.productSummary})` : ''} to ${data.toUserName}`
          : `You received ${data.count} plant(s)${data.productSummary ? ` (${data.productSummary})` : ''} from ${data.fromUserName}`;
        break;
      case 'RANK_UPGRADE':
        body = `Congratulations! You've been promoted to ${data.rankName}`;
        break;
      case 'HAS_NEW_BUYER':
        body = `Your product "${data.productName}" has a buyer ${data.buyerName}${amount ? ` with a value of ${amount}` : ''}, paid via ${data.paymentMethod}.`;
        break;
      case 'WAITING_FOR_CONFIRMATION':
        body = `Plant #${data.productName}${amount ? ` valued at ${amount}` : ''} is awaiting your confirmation that payment was received from ${data.buyerName}.`;
        break;
      case 'SELLER_CONFIRMED':
        body = `${data.sellerName ? `Seller ${data.sellerName}` : 'The seller'} confirmed your payment${amount ? ` ${amount}` : ''}. Plant #${data.productName} is now yours.`;
        break;
      default:
        body = null;
    }

    return { title: TITLES[type] || null, body, details: localizeDetails(data.details) };
  }
}

const notificationService = new NotificationService();

export default notificationService;
export { NotificationService };
