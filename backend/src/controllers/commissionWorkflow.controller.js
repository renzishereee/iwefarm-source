import { Op } from 'sequelize';
import { CommissionLog, CommissionPaymentBatch, User, Order, AuditLog } from '../models/index.js';
import { CommissionService } from '../services/CommissionService.js';

const toPosInt = (v) => {
  const n = Number(v);
  return Number.isInteger(n) && n > 0 ? n : null;
};

const parseIds = (body) => {
  const raw = Array.isArray(body?.log_ids) ? body.log_ids : [];
  return [...new Set(raw.map(Number).filter((n) => Number.isInteger(n) && n > 0))];
};

const hydrate = async (rows) => {
  const userIds = [...new Set(rows.flatMap((r) => [r.from_user_id, r.to_user_id]).filter(Boolean))];
  const orderIds = [...new Set(rows.map((r) => r.order_id).filter(Boolean))];
  const [users, orders] = await Promise.all([
    userIds.length ? User.findAll({ where: { id: userIds }, attributes: ['id', 'full_name', 'phone'], raw: true }) : [],
    orderIds.length ? Order.findAll({ where: { id: orderIds }, attributes: ['id', 'order_no', 'total_amount'], raw: true }) : [],
  ]);
  const uMap = Object.fromEntries(users.map((u) => [u.id, u]));
  const oMap = Object.fromEntries(orders.map((o) => [o.id, o]));
  return rows.map((r) => ({
    id: r.id,
    created_at: r.created_at,
    order_id: r.order_id,
    order_no: oMap[r.order_id]?.order_no || null,
    order_total: Number(oMap[r.order_id]?.total_amount) || null,
    buyer: uMap[r.from_user_id] ? { id: r.from_user_id, full_name: uMap[r.from_user_id].full_name } : null,
    recipient: uMap[r.to_user_id] ? { id: r.to_user_id, full_name: uMap[r.to_user_id].full_name, phone: uMap[r.to_user_id].phone } : null,
    level: r.level,
    percent: (r.calculated_meta || {}).percent ?? null,
    amount: Number(r.amount) || 0,
    status: r.status,
  }));
};

export const listPendingCommissions = async (req, res) => {
  try {
    const status = ['awaiting_approval', 'approved', 'void', 'paid'].includes(req.query.status)
      ? req.query.status : 'awaiting_approval';
    const page = toPosInt(req.query.page) || 1;
    const limit = Math.min(toPosInt(req.query.limit) || 20, 100);

    const where = { status };
    const createdAt = {};
    let hasRange = false;
    if (req.query.from) { createdAt[Op.gte] = new Date(req.query.from); hasRange = true; }
    if (req.query.to) { const d = new Date(req.query.to); d.setHours(23, 59, 59, 999); createdAt[Op.lte] = d; hasRange = true; }
    if (hasRange) where.created_at = createdAt;

    const { count, rows } = await CommissionLog.findAndCountAll({
      where, order: [['created_at', 'DESC']], limit, offset: (page - 1) * limit, raw: true,
    });
    const totalAmount = Number(await CommissionLog.sum('amount', { where })) || 0;

    return res.json({
      success: true,
      data: {
        rows: await hydrate(rows),
        summary: { total_amount: totalAmount, count },
        pagination: { currentPage: page, totalItems: count, totalPages: Math.ceil(count / limit), itemsPerPage: limit },
      },
    });
  } catch (error) {
    console.error('listPendingCommissions error:', error);
    return res.status(500).json({ success: false, message: 'Lỗi server khi lấy danh sách hoa hồng chờ duyệt' });
  }
};

export const approveCommissions = async (req, res) => {
  try {
    const ids = parseIds(req.body);
    if (ids.length === 0) return res.status(400).json({ success: false, message: 'Thiếu log_ids' });
    const [n] = await CommissionLog.update(
      { status: 'approved', approved_by: req.user.id, approved_at: new Date() },
      { where: { id: ids, status: 'awaiting_approval' } },
    );
    await AuditLog.create({ action: 'commission.approve', actor_id: req.user.id, target: `logs:${ids.length}`, meta: { ids, approved: n } });
    return res.json({ success: true, data: { approved: n }, message: `Đã duyệt ${n} khoản hoa hồng` });
  } catch (error) {
    console.error('approveCommissions error:', error);
    return res.status(500).json({ success: false, message: 'Lỗi server khi duyệt hoa hồng' });
  }
};

export const rejectCommissions = async (req, res) => {
  try {
    const ids = parseIds(req.body);
    if (ids.length === 0) return res.status(400).json({ success: false, message: 'Thiếu log_ids' });
    const reason = String(req.body?.reason || 'Admin từ chối').slice(0, 255);
    const [n] = await CommissionLog.update(
      { status: 'void', void_reason: reason },
      { where: { id: ids, status: { [Op.in]: ['awaiting_approval', 'approved'] } } },
    );
    await AuditLog.create({ action: 'commission.reject', actor_id: req.user.id, target: `logs:${ids.length}`, meta: { ids, voided: n, reason } });
    return res.json({ success: true, data: { voided: n }, message: `Đã từ chối ${n} khoản hoa hồng` });
  } catch (error) {
    console.error('rejectCommissions error:', error);
    return res.status(500).json({ success: false, message: 'Lỗi server khi từ chối hoa hồng' });
  }
};

export const payCommissionBatch = async (req, res) => {
  try {
    const ids = parseIds(req.body);
    if (ids.length === 0) return res.status(400).json({ success: false, message: 'Thiếu log_ids' });
    const result = await CommissionService.payApprovedCommissions(ids, { createdBy: req.user.id, note: req.body?.note });
    if (!result.success) return res.status(500).json({ success: false, message: result.error || 'Chi đợt thất bại' });
    await AuditLog.create({
      action: 'commission.pay_batch', actor_id: req.user.id, target: `batch:${result.batchId}`,
      meta: { batchId: result.batchId, paid: result.paid, skipped: result.skipped, total: result.total },
    });
    return res.json({
      success: true,
      data: result,
      message: `Đã chi ${result.paid} khoản (${result.total.toLocaleString('vi-VN')}₫)${result.skipped ? `, bỏ qua ${result.skipped} (ví tổng không đủ)` : ''}`,
    });
  } catch (error) {
    console.error('payCommissionBatch error:', error);
    return res.status(500).json({ success: false, message: 'Lỗi server khi chi đợt hoa hồng' });
  }
};

export const listPaymentBatches = async (req, res) => {
  try {
    const page = toPosInt(req.query.page) || 1;
    const limit = Math.min(toPosInt(req.query.limit) || 20, 100);
    const { count, rows } = await CommissionPaymentBatch.findAndCountAll({
      order: [['created_at', 'DESC']], limit, offset: (page - 1) * limit, raw: true,
    });
    const creatorIds = [...new Set(rows.map((r) => r.created_by).filter(Boolean))];
    const creators = creatorIds.length ? await User.findAll({ where: { id: creatorIds }, attributes: ['id', 'full_name'], raw: true }) : [];
    const cMap = Object.fromEntries(creators.map((u) => [u.id, u.full_name]));
    return res.json({
      success: true,
      data: {
        batches: rows.map((r) => ({ ...r, created_by_name: cMap[r.created_by] || null })),
        pagination: { currentPage: page, totalItems: count, totalPages: Math.ceil(count / limit), itemsPerPage: limit },
      },
    });
  } catch (error) {
    console.error('listPaymentBatches error:', error);
    return res.status(500).json({ success: false, message: 'Lỗi server khi lấy danh sách đợt chi' });
  }
};

export const getMonthlyBonusSummary = async (req, res) => {
  try {
    const month = String(req.query.month || '').trim() || null;
    if (month && !/^\d{4}-\d{2}$/.test(month)) return res.status(400).json({ success: false, message: 'month phải dạng YYYY-MM' });
    const data = await CommissionService.getMonthlyRecruitBonusSummary(month, { includePaid: req.query.include_paid === 'true' });
    return res.json({ success: true, data });
  } catch (error) {
    console.error('getMonthlyBonusSummary error:', error);
    return res.status(500).json({ success: false, message: 'Lỗi server khi tổng hợp thưởng tháng' });
  }
};

export const payMonthlyBonus = async (req, res) => {
  try {
    const month = String(req.body?.month || '').trim();
    if (!/^\d{4}-\d{2}$/.test(month)) return res.status(400).json({ success: false, message: 'month phải dạng YYYY-MM' });
    const result = await CommissionService.payMonthlyRecruitBonuses(month, { createdBy: req.user.id, note: req.body?.note });
    if (!result.success) return res.status(500).json({ success: false, message: result.error || 'Chi thưởng tháng thất bại' });
    await AuditLog.create({
      action: 'commission.pay_monthly_bonus', actor_id: req.user.id, target: `month:${month}`,
      meta: { month, batchId: result.batchId, recipients: result.recipients, total: result.total, skipped: result.skipped },
    }).catch(() => {});
    return res.json({ success: true, data: result, message: `Đã chi thưởng tháng ${month}: ${result.recipients} người, tổng ${(result.total || 0).toLocaleString('vi-VN')}₫${result.skipped ? `, bỏ qua ${result.skipped}` : ''}` });
  } catch (error) {
    console.error('payMonthlyBonus error:', error);
    return res.status(500).json({ success: false, message: 'Lỗi server khi chi thưởng tháng' });
  }
};
