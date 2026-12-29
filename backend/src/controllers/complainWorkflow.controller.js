import { Op } from 'sequelize';
import {
  Complain, ComplainHistory, Product, SellOrder, Trading, User,
} from '../models/index.js';
import { NotificationService } from '../services/NotificationService.js';
import { sendAndPersistToUser } from '../helpers/notificationHelper.js';
import { nowVn } from '../helpers/vnTime.js';

const parseId = (v) => {
  const n = Number.parseInt(v, 10);
  return Number.isNaN(n) || n <= 0 ? null : n;
};

export const COMPLAIN_STATUSES = ['pending', 'processing', 'resolved', 'rejected'];

export const COMPLAIN_STATUS_LABELS = {
  pending: 'Chờ xử lý',
  processing: 'Đang xử lý',
  resolved: 'Đã giải quyết',
  rejected: 'Không chấp nhận khiếu nại',
};

export const logComplainHistory = async ({
  complainId, action, fromStatus = null, toStatus = null, note = null,
  actorId = null, actorRole = null, transaction = null,
}) => {
  try {
    return await ComplainHistory.create({
      complain_id: complainId,
      action,
      from_status: fromStatus,
      to_status: toStatus,
      note,
      actor_id: actorId,
      actor_role: actorRole,
      created_at: nowVn(),
    }, { transaction });
  } catch (e) {
    console.error('logComplainHistory error:', e.message);
    return null;
  }
};

const notifyUser = async (userId, title, body, details = []) => {
  try {
    if (!userId) return;
    const template = NotificationService.createNotificationTemplate('OTHER', {
      title, body, type: 'COMPLAINT_UPDATED', details: details.filter((d) => d && d.value),
    });
    if (template) await sendAndPersistToUser(userId, template);
  } catch (e) {
    console.error('notify complain error:', e.message);
  }
};

const loadComplain = async (complainId) => Complain.findByPk(complainId, {
  include: [
    {
      model: SellOrder,
      include: [
        { model: User, attributes: ['id', 'full_name', 'email', 'phone'] },
        { model: Product, attributes: ['id', 'code', 'name', 'age'] },
      ],
    },
    { model: Trading, include: [{ model: User, attributes: ['id', 'full_name', 'email', 'phone'] }] },
    {
      model: ComplainHistory,
      include: [{ model: User, as: 'actor', attributes: ['id', 'full_name'] }],
    },
  ],
  order: [[ComplainHistory, 'id', 'ASC']],
});

const canView = (complain, user) => {
  const role = String(user.role || '').toLowerCase();
  if (['admin', 'staff'].includes(role)) return true;
  const buyerId = Number(complain.Trading?.User?.id || complain.Trading?.UserId || 0);
  const sellerId = Number(complain.SellOrder?.User?.id || 0);
  return [buyerId, sellerId].includes(Number(user.id));
};

export const getMyComplains = async (req, res) => {
  try {
    const userId = Number(req.user.id);
    const page = parseId(req.query.page) || 1;
    const limit = Math.min(parseId(req.query.limit) || 10, 50);

    const myTradingIds = (await Trading.findAll({ where: { user_id: userId }, attributes: ['id'], raw: true }))
      .map((t) => t.id);
    const mySellOrderIds = (await SellOrder.findAll({ where: { user_id: userId }, attributes: ['id'], raw: true }))
      .map((s) => s.id);

    const or = [];
    if (myTradingIds.length) or.push({ trading_id: { [Op.in]: myTradingIds } });
    if (mySellOrderIds.length) or.push({ sell_order_id: { [Op.in]: mySellOrderIds } });
    if (!or.length) {
      return res.json({ success: true, data: [], pagination: { currentPage: 1, totalPages: 0, totalItems: 0, itemsPerPage: limit } });
    }

    const { count, rows } = await Complain.findAndCountAll({
      where: { [Op.or]: or },
      include: [
        {
          model: SellOrder,
          attributes: ['id', 'user_id', 'price'],
          include: [{ model: Product, attributes: ['id', 'code', 'name', 'age'] }],
        },
        { model: ComplainHistory, separate: true, order: [['id', 'ASC']] },
      ],
      order: [['id', 'DESC']],
      limit,
      offset: (page - 1) * limit,
      distinct: true,
    });

    const data = rows.map((c) => ({
      id: c.id,
      trading_id: c.trading_id,
      sell_order_id: c.sell_order_id,
      reason: c.reason,
      status: c.status,
      status_label: COMPLAIN_STATUS_LABELS[c.status] || c.status,
      resolution: c.resolution,
      created_at: c.created_at,
      handled_at: c.handled_at,
      role: myTradingIds.includes(Number(c.trading_id)) ? 'buyer' : 'seller',
      product: c.SellOrder?.Product || null,
      price: c.SellOrder?.price || null,
      histories: (c.ComplainHistories || []).map((h) => ({
        id: h.id, action: h.action, from_status: h.from_status, to_status: h.to_status,
        note: h.note, actor_role: h.actor_role, created_at: h.created_at,
      })),
    }));

    return res.json({
      success: true,
      data,
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(count / limit),
        totalItems: count,
        itemsPerPage: limit,
      },
    });
  } catch (error) {
    console.error('getMyComplains error:', error);
    return res.status(500).json({ success: false, message: 'Lỗi server khi lấy danh sách khiếu nại của bạn' });
  }
};

export const getComplainDetail = async (req, res) => {
  try {
    const id = parseId(req.params.id);
    if (!id) return res.status(400).json({ success: false, message: 'Mã khiếu nại không hợp lệ' });
    const complain = await loadComplain(id);
    if (!complain) return res.status(404).json({ success: false, message: 'Không tìm thấy khiếu nại' });
    if (!canView(complain, req.user)) {
      return res.status(403).json({ success: false, message: 'Bạn không có quyền xem khiếu nại này' });
    }
    return res.json({
      success: true,
      data: {
        ...complain.toJSON(),
        status_label: COMPLAIN_STATUS_LABELS[complain.status] || complain.status,
      },
    });
  } catch (error) {
    console.error('getComplainDetail error:', error);
    return res.status(500).json({ success: false, message: 'Lỗi server khi lấy chi tiết khiếu nại' });
  }
};

export const updateComplainStatus = async (req, res) => {
  try {
    const complainId = parseId(req.body.complain_id);
    const status = String(req.body.status || '').trim();
    const note = req.body.note ? String(req.body.note).trim() : null;
    const resolution = req.body.resolution ? String(req.body.resolution).trim() : null;

    if (!complainId) return res.status(400).json({ success: false, message: 'Thiếu complain_id' });
    if (!COMPLAIN_STATUSES.includes(status)) {
      return res.status(400).json({ success: false, message: `status chỉ nhận: ${COMPLAIN_STATUSES.join(', ')}` });
    }
    if (['resolved', 'rejected'].includes(status) && !resolution) {
      return res.status(400).json({
        success: false,
        message: 'Phải ghi KẾT QUẢ xử lý khi đóng khiếu nại (để khách hàng đọc được lý do)',
      });
    }

    const complain = await loadComplain(complainId);
    if (!complain) return res.status(404).json({ success: false, message: 'Không tìm thấy khiếu nại' });
    if (['resolved', 'rejected'].includes(complain.status) && complain.status !== status) {
      return res.status(400).json({
        success: false,
        message: `Khiếu nại đã đóng ở trạng thái "${COMPLAIN_STATUS_LABELS[complain.status]}", không đổi trạng thái được nữa`,
      });
    }

    if (status === 'resolved' && complain.Trading?.status === 'trading') {
      return res.status(400).json({
        success: false,
        message: 'Giao dịch vẫn đang chờ xác nhận. Hãy dùng "Xác nhận cho người mua & chuyển cây" để hoàn tất giao dịch trước, hoặc chọn "Không chấp nhận khiếu nại" nếu khiếu nại không đúng.',
      });
    }

    const fromStatus = complain.status;
    complain.status = status;
    if (resolution) complain.resolution = resolution;
    complain.updated_at = nowVn();
    if (['resolved', 'rejected'].includes(status)) {
      complain.handled_by = req.user.id;
      complain.handled_at = nowVn();
    }
    await complain.save();

    await logComplainHistory({
      complainId,
      action: status === 'resolved' ? 'resolved' : status === 'rejected' ? 'rejected' : 'status_changed',
      fromStatus,
      toStatus: status,
      note: resolution || note,
      actorId: req.user.id,
      actorRole: 'admin',
    });

    const buyerId = complain.Trading?.User?.id;
    const sellerId = complain.SellOrder?.User?.id;
    const title = status === 'resolved'
      ? '✅ Khiếu nại của bạn đã được giải quyết'
      : status === 'rejected'
        ? 'ℹ️ Kết quả xử lý khiếu nại'
        : '🔄 Khiếu nại đang được xử lý';
    const body = resolution || note || `Khiếu nại #${complainId} chuyển sang trạng thái: ${COMPLAIN_STATUS_LABELS[status]}`;
    await notifyUser(buyerId, title, body, [{ label: 'Khiếu nại', value: `#${complainId}` }]);
    if (sellerId && sellerId !== buyerId) {
      await notifyUser(sellerId, `ℹ️ Cập nhật khiếu nại #${complainId}`, body, [{ label: 'Khiếu nại', value: `#${complainId}` }]);
    }

    return res.json({
      success: true,
      message: 'Đã cập nhật khiếu nại',
      data: { id: complainId, status, status_label: COMPLAIN_STATUS_LABELS[status], resolution: complain.resolution },
    });
  } catch (error) {
    console.error('updateComplainStatus error:', error);
    return res.status(500).json({ success: false, message: 'Lỗi server khi cập nhật khiếu nại' });
  }
};

export const addComplainNote = async (req, res) => {
  try {
    const complainId = parseId(req.body.complain_id);
    const note = req.body.note ? String(req.body.note).trim() : null;
    if (!complainId || !note) {
      return res.status(400).json({ success: false, message: 'Thiếu complain_id hoặc nội dung ghi chú' });
    }
    const complain = await Complain.findByPk(complainId);
    if (!complain) return res.status(404).json({ success: false, message: 'Không tìm thấy khiếu nại' });

    if (complain.status === 'pending') {
      complain.status = 'processing';
      complain.updated_at = nowVn();
      await complain.save();
      await logComplainHistory({
        complainId, action: 'status_changed', fromStatus: 'pending', toStatus: 'processing',
        note: 'Bắt đầu xử lý', actorId: req.user.id, actorRole: 'admin',
      });
    }

    const history = await logComplainHistory({
      complainId, action: 'note', note, actorId: req.user.id, actorRole: 'admin',
    });
    return res.json({ success: true, message: 'Đã ghi diễn biến xử lý', data: history });
  } catch (error) {
    console.error('addComplainNote error:', error);
    return res.status(500).json({ success: false, message: 'Lỗi server khi ghi diễn biến' });
  }
};
