import { Op } from 'sequelize';
import { sequelize } from '../config/database.js';
import {
  Branch,
  BranchProcessedProduct,
  Order,
  OrderItem,
  PlatformFeeRule,
  PlatformFeeSettlement,
} from '../models/index.js';
import {
  calculatePlatformFeeBreakdown,
} from '../helpers/nestBusinessRules.js';

const positiveId = (value) => {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
};
const percentValue = (value) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 && parsed <= 100 ? parsed : null;
};
const dateOnly = (value) => /^\d{4}-\d{2}-\d{2}$/.test(String(value || '')) ? String(value) : null;

const periodBounds = (periodStart, periodEnd) => {
  const start = new Date(`${periodStart}T00:00:00.000+07:00`);
  const endExclusive = new Date(`${periodEnd}T00:00:00.000+07:00`);
  endExclusive.setUTCDate(endExclusive.getUTCDate() + 1);
  return { start, endExclusive };
};

const resolveRules = async (branchId, periodStart, periodEnd, transaction) => {
  const bounds = periodBounds(periodStart, periodEnd);
  return PlatformFeeRule.findAll({
    where: {
      branch_id: branchId,
      effective_from: { [Op.lt]: bounds.endExclusive },
      [Op.or]: [{ effective_to: null }, { effective_to: { [Op.gt]: bounds.start } }],
    },
    order: [['effective_from', 'ASC'], ['id', 'ASC']],
    transaction,
  });
};

export const listRules = async (req, res) => {
  try {
    const where = {};
    if (req.query.branch_id) where.branch_id = positiveId(req.query.branch_id);
    const rows = await PlatformFeeRule.findAll({
      where,
      include: [{ model: Branch, attributes: ['id', 'name', 'code'] }],
      order: [['branch_id', 'ASC'], ['effective_from', 'DESC']],
    });
    return res.json({ success: true, data: rows });
  } catch (error) {
    console.error('listRules error:', error);
    return res.status(500).json({ success: false, message: 'Không thể tải cấu hình phí nền tảng' });
  }
};

export const createRule = async (req, res) => {
  const transaction = await sequelize.transaction();
  try {
    const branchId = positiveId(req.body.branch_id);
    const percent = percentValue(req.body.percent);
    const effectiveFrom = new Date(req.body.effective_from);
    if (!branchId || percent === null || Number.isNaN(effectiveFrom.getTime())) {
      await transaction.rollback();
      return res.status(400).json({ success: false, message: 'Chi nhánh, phần trăm hoặc ngày hiệu lực không hợp lệ' });
    }
    const branch = await Branch.findByPk(branchId, { transaction, lock: transaction.LOCK.UPDATE });
    if (!branch) {
      await transaction.rollback();
      return res.status(404).json({ success: false, message: 'Không tìm thấy chi nhánh' });
    }
    const duplicate = await PlatformFeeRule.findOne({
      where: { branch_id: branchId, effective_from: effectiveFrom },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (duplicate) {
      await transaction.rollback();
      return res.status(409).json({ success: false, message: 'Chi nhánh đã có cấu hình tại thời điểm hiệu lực này' });
    }
    const [current, next] = await Promise.all([
      PlatformFeeRule.findOne({
      where: {
        branch_id: branchId,
        effective_from: { [Op.lt]: effectiveFrom },
        [Op.or]: [{ effective_to: null }, { effective_to: { [Op.gt]: effectiveFrom } }],
      },
      order: [['effective_from', 'DESC'], ['id', 'DESC']],
      transaction,
      lock: transaction.LOCK.UPDATE,
      }),
      PlatformFeeRule.findOne({
        where: { branch_id: branchId, effective_from: { [Op.gt]: effectiveFrom } },
        order: [['effective_from', 'ASC'], ['id', 'ASC']],
        transaction,
        lock: transaction.LOCK.UPDATE,
      }),
    ]);
    if (current) await current.update({ effective_to: effectiveFrom }, { transaction });
    const rule = await PlatformFeeRule.create({
      branch_id: branchId,
      percent,
      effective_from: effectiveFrom,
      effective_to: next ? next.effective_from : null,
      changed_by: req.user.id,
      change_reason: req.body.change_reason ? String(req.body.change_reason).trim() : null,
    }, { transaction });
    await transaction.commit();
    return res.status(201).json({ success: true, data: rule, message: 'Đã lưu phần trăm phí nền tảng' });
  } catch (error) {
    await transaction.rollback();
    console.error('createRule error:', error);
    return res.status(500).json({ success: false, message: 'Không thể lưu phần trăm phí nền tảng' });
  }
};

const calculateRevenue = async (branchId, startAt, endExclusive, transaction = null) => {
  const rows = await OrderItem.findAll({
    attributes: [
      [sequelize.fn('SUM', sequelize.col('OrderItem.total_price')), 'gross_revenue'],
      [sequelize.fn('SUM', sequelize.col('OrderItem.quantity')), 'units'],
    ],
    include: [
      {
        model: BranchProcessedProduct,
        attributes: [],
        required: true,
        where: { branch_id: branchId },
      },
      {
        model: Order,
        attributes: [],
        required: true,
        where: {
          status: { [Op.in]: ['paid', 'processing', 'completed'] },
          paid_at: {
            [Op.gte]: startAt,
            [Op.lt]: endExclusive,
          },
        },
      },
    ],
    raw: true,
    transaction,
  });
  return Number(rows[0]?.gross_revenue || 0);
};

const calculateSettlementSnapshot = async (branchId, periodStart, periodEnd, transaction = null) => {
  const bounds = periodBounds(periodStart, periodEnd);
  const rules = await resolveRules(branchId, periodStart, periodEnd, transaction);
  if (!rules.length || new Date(rules[0].effective_from) > bounds.start) return null;

  const segments = [];
  let coveredUntil = bounds.start;

  for (const [index, rule] of rules.entries()) {
    const ruleStart = new Date(rule.effective_from);
    const ruleEndExclusive = rule.effective_to ? new Date(rule.effective_to) : bounds.endExclusive;
    const nextRuleStart = rules[index + 1]
      ? new Date(rules[index + 1].effective_from)
      : bounds.endExclusive;
    const segmentStart = new Date(Math.max(bounds.start.getTime(), ruleStart.getTime()));
    const segmentEndExclusive = new Date(Math.min(
      bounds.endExclusive.getTime(),
      ruleEndExclusive.getTime(),
      nextRuleStart.getTime()
    ));
    if (segmentStart >= segmentEndExclusive) continue;
    if (segmentStart > coveredUntil) return null;

    const segmentRevenue = await calculateRevenue(branchId, segmentStart, segmentEndExclusive, transaction);
    coveredUntil = new Date(Math.max(coveredUntil.getTime(), segmentEndExclusive.getTime()));
    segments.push({
      rule_id: rule.id,
      percent: Number(rule.percent),
      from: segmentStart.toISOString(),
      to_exclusive: segmentEndExclusive.toISOString(),
      grossRevenue: segmentRevenue,
    });
  }
  if (coveredUntil < bounds.endExclusive) return null;
  const totals = calculatePlatformFeeBreakdown(segments);
  const ruleBreakdown = totals.segments.map((segment) => ({
    rule_id: segment.rule_id,
    percent: segment.percent,
    from: segment.from,
    to_exclusive: segment.to_exclusive,
    gross_revenue: segment.grossRevenue,
    fee_amount: segment.feeAmount,
  }));
  return {
    grossRevenue: totals.grossRevenue,
    feeAmount: totals.feeAmount,
    feePercent: totals.effectivePercent,
    ruleBreakdown,
  };
};

export const previewSettlement = async (req, res) => {
  try {
    const branchId = positiveId(req.query.branch_id);
    const periodStart = dateOnly(req.query.period_start);
    const periodEnd = dateOnly(req.query.period_end);
    if (!branchId || !periodStart || !periodEnd || periodStart > periodEnd) {
      return res.status(400).json({ success: false, message: 'Kỳ đối soát không hợp lệ' });
    }
    const snapshot = await calculateSettlementSnapshot(branchId, periodStart, periodEnd);
    if (!snapshot) return res.status(409).json({ success: false, message: 'Cấu hình phần trăm chưa phủ kín toàn bộ kỳ đối soát' });
    return res.json({
      success: true,
      data: {
        branch_id: branchId,
        period_start: periodStart,
        period_end: periodEnd,
        gross_revenue: snapshot.grossRevenue,
        fee_percent: snapshot.feePercent,
        fee_amount: snapshot.feeAmount,
        rule_breakdown: snapshot.ruleBreakdown,
      },
    });
  } catch (error) {
    console.error('previewSettlement error:', error);
    return res.status(500).json({ success: false, message: 'Không thể tính phí nền tảng' });
  }
};

export const createSettlement = async (req, res) => {
  const transaction = await sequelize.transaction();
  try {
    const branchId = positiveId(req.body.branch_id);
    const periodStart = dateOnly(req.body.period_start);
    const periodEnd = dateOnly(req.body.period_end);
    if (!branchId || !periodStart || !periodEnd || periodStart > periodEnd) {
      await transaction.rollback();
      return res.status(400).json({ success: false, message: 'Kỳ đối soát không hợp lệ' });
    }
    const branch = await Branch.findByPk(branchId, {
      transaction,
      lock: transaction.LOCK.UPDATE,
      attributes: ['id'],
    });
    if (!branch) {
      await transaction.rollback();
      return res.status(404).json({ success: false, message: 'Không tìm thấy chi nhánh' });
    }
    const existing = await PlatformFeeSettlement.findOne({
      where: { branch_id: branchId, period_start: periodStart, period_end: periodEnd },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (existing) {
      await transaction.rollback();
      return res.json({ success: true, data: existing, idempotent: true });
    }
    const snapshot = await calculateSettlementSnapshot(branchId, periodStart, periodEnd, transaction);
    if (!snapshot) {
      await transaction.rollback();
      return res.status(409).json({ success: false, message: 'Cấu hình phần trăm chưa phủ kín toàn bộ kỳ đối soát' });
    }
    const settlement = await PlatformFeeSettlement.create({
      branch_id: branchId,
      period_start: periodStart,
      period_end: periodEnd,
      gross_revenue: snapshot.grossRevenue,
      fee_percent: snapshot.feePercent,
      fee_amount: snapshot.feeAmount,
      rule_breakdown: snapshot.ruleBreakdown,
      status: 'draft',
      created_by: req.user.id,
    }, { transaction });
    await transaction.commit();
    return res.status(201).json({ success: true, data: settlement, message: 'Đã tạo kỳ đối soát phí nền tảng' });
  } catch (error) {
    await transaction.rollback();
    console.error('createSettlement error:', error);
    return res.status(500).json({ success: false, message: 'Không thể tạo kỳ đối soát' });
  }
};

export const listSettlements = async (req, res) => {
  try {
    const where = {};
    if (req.query.branch_id) where.branch_id = positiveId(req.query.branch_id);
    if (req.query.status) where.status = req.query.status;
    const rows = await PlatformFeeSettlement.findAll({
      where,
      include: [{ model: Branch, attributes: ['id', 'name', 'code'] }],
      order: [['period_end', 'DESC'], ['id', 'DESC']],
      limit: 200,
    });
    return res.json({ success: true, data: rows });
  } catch (error) {
    console.error('listSettlements error:', error);
    return res.status(500).json({ success: false, message: 'Không thể tải kỳ đối soát' });
  }
};

export const updateSettlementStatus = async (req, res) => {
  const transaction = await sequelize.transaction();
  try {
    const settlement = await PlatformFeeSettlement.findByPk(positiveId(req.params.id), {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!settlement) {
      await transaction.rollback();
      return res.status(404).json({ success: false, message: 'Không tìm thấy kỳ đối soát' });
    }
    const nextStatus = String(req.body.status || '');
    const allowed = {
      draft: ['confirmed', 'cancelled'],
      confirmed: ['paid', 'cancelled'],
      paid: [],
      cancelled: [],
    };
    if (!allowed[settlement.status]?.includes(nextStatus)) {
      await transaction.rollback();
      return res.status(409).json({ success: false, message: 'Không thể chuyển trạng thái kỳ đối soát' });
    }
    const updates = { status: nextStatus };
    if (nextStatus === 'confirmed') updates.confirmed_at = new Date();
    if (nextStatus === 'paid') updates.paid_at = new Date();
    await settlement.update(updates, { transaction });
    await transaction.commit();
    return res.json({ success: true, data: settlement, message: 'Đã cập nhật trạng thái đối soát' });
  } catch (error) {
    await transaction.rollback();
    console.error('updateSettlementStatus error:', error);
    return res.status(500).json({ success: false, message: 'Không thể cập nhật kỳ đối soát' });
  }
};

const csvCell = (value) => {
  const text = String(value ?? '');
  return `"${text.replaceAll('"', '""')}"`;
};

export const exportSettlements = async (req, res) => {
  try {
    const where = {};
    if (req.query.branch_id) where.branch_id = positiveId(req.query.branch_id);
    const rows = await PlatformFeeSettlement.findAll({
      where,
      include: [{ model: Branch, attributes: ['name', 'code'] }],
      order: [['period_end', 'DESC'], ['id', 'DESC']],
    });
    const header = ['ID', 'Chi nhánh', 'Mã chi nhánh', 'Từ ngày', 'Đến ngày', 'Doanh thu', 'Phần trăm hiệu dụng', 'Phí nền tảng', 'Trạng thái', 'Chi tiết mức phí'];
    const lines = [
      header.map(csvCell).join(','),
      ...rows.map((row) => [
        row.id, row.Branch?.name, row.Branch?.code, row.period_start, row.period_end,
        row.gross_revenue, row.fee_percent, row.fee_amount, row.status,
        JSON.stringify(row.rule_breakdown || []),
      ].map(csvCell).join(',')),
    ];
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="platform-fee-settlements.csv"');
    return res.send(`\uFEFF${lines.join('\n')}`);
  } catch (error) {
    console.error('exportSettlements error:', error);
    return res.status(500).json({ success: false, message: 'Không thể xuất báo cáo đối soát' });
  }
};
