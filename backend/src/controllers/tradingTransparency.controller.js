import { Op } from 'sequelize';
import {
  Complain, ComplainHistory, Product, SellOrder, SellOrderPaymentMethod,
  Trading, TradingReview, User,
} from '../models/index.js';
import { getReputation, listReviewableTradings, buyerIdOf } from '../services/TradingReputationService.js';

const parseId = (v) => {
  const n = Number.parseInt(v, 10);
  return Number.isNaN(n) || n <= 0 ? null : n;
};

const STEP_LABELS = [
  { key: 'created', label: 'Chọn người mua / khớp lệnh' },
  { key: 'terms', label: 'Xác nhận điều khoản & thông tin thanh toán' },
  { key: 'paid', label: 'Người mua chuyển khoản và tải biên lai' },
  { key: 'confirmed', label: 'Người bán xác nhận đã nhận tiền' },
  { key: 'transferred', label: 'Chuyển quyền sở hữu cây' },
  { key: 'done', label: 'Hoàn tất giao dịch' },
];

const buildSteps = (trading) => {
  const isPoint = trading.settle_method === 'point';
  const at = {
    created: trading.created_at || trading.matched_at,
    terms: trading.tax_terms_accepted_at || trading.created_at || trading.matched_at,
    paid: trading.paid_at,
    confirmed: trading.confirmed_at,
    transferred: trading.completed_at,
    done: trading.completed_at,
  };
  return STEP_LABELS.map((s, i) => ({
    step: i + 1,
    key: s.key,
    label: isPoint && s.key === 'paid' ? 'Trừ điểm người mua, cộng điểm người bán' : s.label,
    at: at[s.key] || null,
    done: Boolean(at[s.key]),
  }));
};

export const getTradingTimeline = async (req, res) => {
  try {
    const tradingId = parseId(req.params.id);
    if (!tradingId) return res.status(400).json({ success: false, message: 'Mã giao dịch không hợp lệ' });

    const trading = await Trading.findByPk(tradingId, {
      include: [
        {
          model: SellOrder,
          include: [
            { model: User, attributes: ['id', 'full_name', 'rating_avg', 'rating_count', 'completed_trades_count'] },
            { model: SellOrderPaymentMethod, attributes: ['id', 'payment_method'] },
            {
              model: Product,
              attributes: ['id', 'code', 'name', 'age', 'birth_date', 'images', 'status'],
            },
          ],
        },
        { model: User, attributes: ['id', 'full_name', 'rating_avg', 'rating_count', 'completed_trades_count'] },
      ],
    });
    if (!trading) return res.status(404).json({ success: false, message: 'Không tìm thấy giao dịch' });

    const buyerId = buyerIdOf(trading);
    const sellerId = Number(trading.SellOrder?.user_id);
    const isAdmin = ['admin', 'staff'].includes(String(req.user.role || '').toLowerCase());
    if (!isAdmin && ![buyerId, sellerId].includes(Number(req.user.id))) {
      return res.status(403).json({ success: false, message: 'Bạn không tham gia giao dịch này' });
    }

    const [reviews, complain] = await Promise.all([
      TradingReview.findAll({
        where: { trading_id: tradingId },
        include: [{ model: User, as: 'reviewer', attributes: ['id', 'full_name'] }],
        order: [['id', 'ASC']],
      }),
      Complain.findOne({
        where: { trading_id: tradingId },
        include: [{
          model: ComplainHistory,
          include: [{ model: User, as: 'actor', attributes: ['id', 'full_name'] }],
        }],
        order: [[ComplainHistory, 'id', 'ASC']],
      }),
    ]);

    return res.json({
      success: true,
      data: {
        trading: {
          id: trading.id,
          status: trading.status,
          quantity: trading.trading_quantity,
          price: Number(trading.matched_price || trading.SellOrder?.price || 0),
          settle_method: trading.settle_method
            || (trading.SellOrder?.SellOrderPaymentMethods?.[0]?.payment_method ?? null),
          match_type: trading.match_type,
          transfer_content: trading.transfer_content,
          transfer_image: trading.transfer_image,
          payment_deadline: trading.payment_deadline,
          cancel_reason: trading.cancel_reason,
          timestamps: {
            created_at: trading.created_at,
            matched_at: trading.matched_at,
            tax_terms_accepted_at: trading.tax_terms_accepted_at,
            paid_at: trading.paid_at,
            confirmed_at: trading.confirmed_at,
            completed_at: trading.completed_at,
            cancelled_at: trading.cancelled_at,
          },
        },
        steps: buildSteps(trading),
        buyer: trading.User,
        seller: trading.SellOrder?.User || null,
        product: trading.SellOrder?.Product || null,
        sell_order: trading.SellOrder
          ? { id: trading.SellOrder.id, price: trading.SellOrder.price, status: trading.SellOrder.status }
          : null,
        reviews,
        complain,
      },
    });
  } catch (error) {
    console.error('getTradingTimeline error:', error);
    return res.status(500).json({ success: false, message: 'Lỗi server khi lấy lịch sử giao dịch' });
  }
};

export const getUserReputation = async (req, res) => {
  try {
    const userId = parseId(req.query.user_id) || Number(req.user.id);
    const data = await getReputation(userId);
    if (!data) return res.status(404).json({ success: false, message: 'Không tìm thấy người dùng' });
    return res.json({ success: true, data });
  } catch (error) {
    console.error('getUserReputation error:', error);
    return res.status(500).json({ success: false, message: 'Lỗi server khi lấy điểm uy tín' });
  }
};

export const getPendingReviews = async (req, res) => {
  try {
    const data = await listReviewableTradings(req.user.id);
    return res.json({ success: true, data });
  } catch (error) {
    console.error('getPendingReviews error:', error);
    return res.status(500).json({ success: false, message: 'Lỗi server khi lấy danh sách cần đánh giá' });
  }
};

export const getMyTradingHistory = async (req, res) => {
  try {
    const userId = Number(req.user.id);
    const page = parseId(req.query.page) || 1;
    const limit = Math.min(parseId(req.query.limit) || 10, 50);

    const sellOrderIds = (await SellOrder.findAll({
      where: { user_id: userId }, attributes: ['id'], raw: true,
    })).map((s) => s.id);

    const where = sellOrderIds.length
      ? { [Op.or]: [{ user_id: userId }, { sell_order_id: { [Op.in]: sellOrderIds } }] }
      : { user_id: userId };
    if (req.query.status && ['trading', 'completed', 'cancelled'].includes(req.query.status)) {
      where.status = req.query.status;
    }

    const { count, rows } = await Trading.findAndCountAll({
      where,
      include: [
        {
          model: SellOrder,
          attributes: ['id', 'user_id', 'price', 'status'],
          include: [
            { model: User, attributes: ['id', 'full_name'] },
            { model: Product, attributes: ['id', 'code', 'name', 'age', 'images'] },
          ],
        },
        { model: User, attributes: ['id', 'full_name'] },
        { model: Complain, attributes: ['id', 'status', 'resolution'], required: false },
      ],
      order: [['id', 'DESC']],
      limit,
      offset: (page - 1) * limit,
      distinct: true,
    });

    const data = rows.map((t) => ({
      id: t.id,
      role: buyerIdOf(t) === userId ? 'buyer' : 'seller',
      status: t.status,
      price: Number(t.matched_price || t.SellOrder?.price || 0),
      settle_method: t.settle_method,
      match_type: t.match_type,
      created_at: t.created_at,
      paid_at: t.paid_at,
      confirmed_at: t.confirmed_at,
      completed_at: t.completed_at,
      cancelled_at: t.cancelled_at,
      cancel_reason: t.cancel_reason,
      counterpart: buyerIdOf(t) === userId ? t.SellOrder?.User || null : t.User || null,
      product: t.SellOrder?.Product || null,
      complain: t.Complain || null,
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
    console.error('getMyTradingHistory error:', error);
    return res.status(500).json({ success: false, message: 'Lỗi server khi lấy lịch sử giao dịch của bạn' });
  }
};
