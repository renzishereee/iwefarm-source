import { Op } from 'sequelize';
import { sequelize } from '../config/database.js';
import { SellOrder, Trading, TradingReview, User } from '../models/index.js';

const round1 = (n) => (n === null || n === undefined ? null : Math.round(Number(n) * 10) / 10);

export const buyerIdOf = (trading) => Number(
  trading?.UserId ?? trading?.get?.('UserId') ?? trading?.user_id ?? trading?.User?.id ?? 0,
);

export const getTradeCounts = async (userId) => {
  const [rows] = await sequelize.query(
    `SELECT
        SUM(CASE WHEN t.status = 'completed' THEN 1 ELSE 0 END)  AS completed,
        SUM(CASE WHEN t.status = 'cancelled' THEN 1 ELSE 0 END)  AS cancelled,
        SUM(CASE WHEN t.status = 'trading'   THEN 1 ELSE 0 END)  AS in_progress,
        SUM(CASE WHEN t.status = 'completed' AND t.user_id = :uid THEN 1 ELSE 0 END) AS completed_as_buyer,
        SUM(CASE WHEN t.status = 'completed' AND s.user_id = :uid THEN 1 ELSE 0 END) AS completed_as_seller
     FROM tradings t
     LEFT JOIN sell_orders s ON s.id = t.sell_order_id
     WHERE t.user_id = :uid OR s.user_id = :uid`,
    { replacements: { uid: Number(userId) } },
  );
  const r = rows?.[0] || {};
  const completed = Number(r.completed || 0);
  const cancelled = Number(r.cancelled || 0);
  const finished = completed + cancelled;
  return {
    completed,
    cancelled,
    in_progress: Number(r.in_progress || 0),
    completed_as_buyer: Number(r.completed_as_buyer || 0),
    completed_as_seller: Number(r.completed_as_seller || 0),
    total_finished: finished,
    success_rate: finished > 0 ? Math.round((completed / finished) * 100) : null,
  };
};

export const getRatingStats = async (userId) => {
  const rows = await TradingReview.findAll({
    where: { reviewee_id: userId },
    attributes: [
      'direction',
      [sequelize.fn('AVG', sequelize.col('rating')), 'avg'],
      [sequelize.fn('COUNT', sequelize.col('id')), 'cnt'],
    ],
    group: ['direction'],
    raw: true,
  });
  const byDirection = { buyer_to_seller: { avg: null, count: 0 }, seller_to_buyer: { avg: null, count: 0 } };
  let sum = 0;
  let count = 0;
  for (const r of rows) {
    const avg = round1(r.avg);
    const cnt = Number(r.cnt || 0);
    if (byDirection[r.direction]) byDirection[r.direction] = { avg, count: cnt };
    sum += Number(r.avg || 0) * cnt;
    count += cnt;
  }
  return {
    rating_avg: count ? round1(sum / count) : null,
    rating_count: count,
    as_seller: byDirection.buyer_to_seller,
    as_buyer: byDirection.seller_to_buyer,
  };
};

export const refreshUserRatingCache = async (userId, transaction = null) => {
  const agg = await TradingReview.findOne({
    where: { reviewee_id: userId },
    attributes: [
      [sequelize.fn('AVG', sequelize.col('rating')), 'avg'],
      [sequelize.fn('COUNT', sequelize.col('id')), 'cnt'],
    ],
    raw: true,
    transaction,
  });
  const avg = agg?.avg ? round1(agg.avg) : null;
  const cnt = Number(agg?.cnt || 0);
  await User.update({ rating_avg: avg, rating_count: cnt }, { where: { id: userId }, transaction });
  return { rating_avg: avg, rating_count: cnt };
};

export const getReputation = async (userId) => {
  const user = await User.findByPk(userId, {
    attributes: ['id', 'full_name', 'completed_trades_count', 'seller_verified_type', 'rating_avg', 'rating_count'],
  });
  if (!user) return null;
  const [counts, rating] = await Promise.all([getTradeCounts(userId), getRatingStats(userId)]);
  const reviews = await TradingReview.findAll({
    where: { reviewee_id: userId },
    include: [{ model: User, as: 'reviewer', attributes: ['id', 'full_name'] }],
    order: [['id', 'DESC']],
    limit: 20,
  });
  return {
    user: {
      id: user.id,
      full_name: user.full_name,
      seller_verified_type: user.seller_verified_type,
    },
    rating,
    trades: counts,
    reviews,
  };
};

export const listReviewableTradings = async (userId) => {
  const tradings = await Trading.findAll({
    where: { status: { [Op.in]: ['completed', 'cancelled'] } },
    include: [{ model: SellOrder, attributes: ['id', 'user_id', 'price', 'product_id'], required: true }],
    order: [['id', 'DESC']],
    limit: 100,
  });
  const mine = tradings.filter((t) => buyerIdOf(t) === Number(userId) || Number(t.SellOrder?.user_id) === Number(userId));
  if (!mine.length) return [];
  const reviewed = await TradingReview.findAll({
    where: { trading_id: { [Op.in]: mine.map((t) => t.id) }, reviewer_id: userId },
    attributes: ['trading_id'],
    raw: true,
  });
  const done = new Set(reviewed.map((r) => Number(r.trading_id)));
  return mine
    .filter((t) => !done.has(Number(t.id)))
    .map((t) => ({
      trading_id: t.id,
      status: t.status,
      price: t.matched_price || t.SellOrder?.price,
      completed_at: t.completed_at,
      role: buyerIdOf(t) === Number(userId) ? 'buyer' : 'seller',
      counterpart_id: buyerIdOf(t) === Number(userId) ? t.SellOrder?.user_id : buyerIdOf(t),
    }));
};

export default { getTradeCounts, getRatingStats, getReputation, refreshUserRatingCache, listReviewableTradings };
