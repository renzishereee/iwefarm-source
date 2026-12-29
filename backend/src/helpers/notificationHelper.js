import NotificationService, { NotificationService as NotificationServiceClass } from '../services/NotificationService.js';
import { Notification, User } from '../models/index.js';

const NOTIFICATION_TYPES = new Set([
  'ORDER_CREATED', 'ORDER_PAID', 'ORDER_CANCELLED', 'COMMISSION_RECEIVED', 'TRANSFER_PLANT',
  'WALLET_DEPOSIT', 'WALLET_WITHDRAW', 'RANK_UPGRADE', 'SYSTEM_ANNOUNCEMENT', 'PRODUCT_AVAILABLE',
  'REFERRAL_BONUS', 'TRANSFER_SENT', 'TRANSFER_RECEIVED', 'HAS_NEW_BUYER', 'WAITING_FOR_CONFIRMATION',
  'SELLER_CONFIRMED', 'QR_PAYMENT_ORDER', 'COMMISSION_LOG', 'DOCUMENT_APPROVED', 'DOCUMENT_REJECTED',
  'DOCUMENT_DELETED', 'QUOTA_NEAR', 'QUOTA_REACHED', 'QUOTA_AT_RISK', 'OTHER',
]);

const safeNotificationType = (rawType, dataPayload) => {
  const t = rawType ? String(rawType) : 'OTHER';
  if (NOTIFICATION_TYPES.has(t)) return t;
  if (dataPayload && typeof dataPayload === 'object' && !dataPayload.subtype) dataPayload.subtype = t;
  return 'OTHER';
};

export async function sendAndPersistToUser(userId, template, extraData = {}) {
  if (!template) return { success: false, error: 'No template provided' };

  try {
    const dataPayload = { ...template.data, ...extraData };
    const actionUrl = template.action_url || template.actionUrl || dataPayload.action_url || dataPayload.actionUrl || null;

    const user = await User.findByPk(userId, { attributes: ['fcm_token', 'language'] });
    let title = template.title;
    let body = template.body;
    const loc = NotificationServiceClass.localizeNotificationData(dataPayload, user?.language || 'vi');
    if (loc) {
      if (loc.title) title = loc.title;
      if (loc.body) body = loc.body;
      if (loc.details) dataPayload.details = loc.details;
    }
    const localizedTemplate = { ...template, title, body, data: dataPayload };

    if (!NotificationService.isReady()) {
      await Notification.create({
        user_id: userId,
        title,
        body,
        type: safeNotificationType(template.data?.type, dataPayload),
        data: dataPayload,
        action_url: actionUrl,
        status: 'SENT',
        sent_at: null
      });
      return { success: false, error: 'NotificationService not ready, persisted for retry' };
    }

    const result = await NotificationService.sendToUser(userId, localizedTemplate, dataPayload);

    await Notification.create({
      user_id: userId,
      title,
      body,
      type: safeNotificationType(template.data?.type, dataPayload),
      data: dataPayload,
      action_url: actionUrl,
      status: result.success ? 'DELIVERED' : 'FAILED',
      fcm_token: user?.fcm_token || null,
      fcm_response: result,
      sent_at: result.success ? new Date() : null,
      error_message: result.success ? null : result.error || (result.responses ? JSON.stringify(result.responses) : null)
    });

    return result;
  } catch (err) {
    console.error('sendAndPersistToUser error:', err);
    try {
      await Notification.create({
        user_id: userId,
        title: template.title,
        body: template.body,
        type: safeNotificationType(template.data?.type, null),
        data: { ...template.data, ...extraData },
        action_url: template.action_url || template.actionUrl || extraData.action_url || extraData.actionUrl || null,
        status: 'FAILED',
        sent_at: null,
        error_message: err.message
      });
    } catch (e) {
      console.error('Fallback persist failed:', e);
    }
    return { success: false, error: err.message };
  }
}
