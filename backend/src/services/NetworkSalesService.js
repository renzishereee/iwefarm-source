import { Op } from 'sequelize';
import { Order } from '../models/index.js';

export const PAID_ORDER_STATUSES = ['paid', 'completed'];

export const sumPaidOrders = async (userIds, { from, to } = {}) => {
  const where = { status: { [Op.in]: PAID_ORDER_STATUSES } };
  if (userIds !== null) where.user_id = { [Op.in]: userIds.length ? userIds : [0] };
  const createdAt = {};
  let hasRange = false;
  if (from) { createdAt[Op.gte] = from; hasRange = true; }
  if (to) { createdAt[Op.lte] = to; hasRange = true; }
  if (hasRange) where.created_at = createdAt;
  return Number(await Order.sum('total_amount', { where })) || 0;
};

export const periodBounds = (now = new Date()) => {
  const y = now.getFullYear();
  const startOfDay = new Date(y, now.getMonth(), now.getDate());
  const dow = (now.getDay() + 6) % 7;
  const startOfWeek = new Date(y, now.getMonth(), now.getDate() - dow);
  const startOfMonth = new Date(y, now.getMonth(), 1);
  const qIdx = Math.floor(now.getMonth() / 3);
  const startOfQuarter = new Date(y, qIdx * 3, 1);
  const endOfQuarter = new Date(y, qIdx * 3 + 3, 0, 23, 59, 59, 999);
  const startOfYear = new Date(y, 0, 1);
  return { now, startOfDay, startOfWeek, startOfMonth, startOfQuarter, endOfQuarter, startOfYear, quarterKey: `${y}-Q${qIdx + 1}` };
};

export const daysLeftInQuarter = (b = periodBounds()) =>
  Math.max(0, Math.ceil((b.endOfQuarter - b.now) / 86400000));
