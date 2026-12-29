import ExcelJS from 'exceljs';
import { Op } from 'sequelize';
import { sequelize } from '../config/database.js';
import {
  User, Referral, UserSales, CommissionLog, Order, OrderItem, Product,
} from '../models/index.js';
import { getScopedDownlineIds, isMemberInScope } from '../services/NetworkScopeService.js';
import { sumPaidOrders } from '../services/NetworkSalesService.js';
import { logAudit, clientIp } from '../helpers/auditLogger.js';

const PAID_ORDER_STATUSES = ['completed', 'paid'];
const AGENT_ROLES = ['customer', 'ctv', 'dai_ly', 'tong_dai_ly'];

const toPosInt = (v) => {
  const n = Number(v);
  return Number.isInteger(n) && n > 0 ? n : null;
};

const loadMe = (req) =>
  User.findOne({
    where: { id: req.user.id },
    attributes: ['id', 'role', 'agent_role', 'full_name'],
    raw: true,
  });

const periodBounds = () => {
  const now = new Date();
  const y = now.getFullYear();
  const startOfDay = new Date(y, now.getMonth(), now.getDate());
  const dow = (now.getDay() + 6) % 7;
  const startOfWeek = new Date(y, now.getMonth(), now.getDate() - dow);
  const startOfMonth = new Date(y, now.getMonth(), 1);
  const startOfQuarter = new Date(y, Math.floor(now.getMonth() / 3) * 3, 1);
  const startOfYear = new Date(y, 0, 1);
  return { startOfDay, startOfWeek, startOfMonth, startOfQuarter, startOfYear };
};

const scopeIn = (ids, extra = []) => {
  if (ids === null) return undefined;
  const list = [...new Set([...ids, ...extra])];
  return { [Op.in]: list.length ? list : [0] };
};

const sumSales = async (userWhere, extra = {}) =>
  Number(
    (await UserSales.sum('amount', {
      where: { type: 'purchase', ...(userWhere ? { user_id: userWhere } : {}), ...extra },
    })) || 0,
  );

export const getNetworkDashboard = async (req, res) => {
  try {
    const me = await loadMe(req);
    if (!me) return res.status(401).json({ success: false, message: 'Không xác thực user' });
    const scopedIds = await getScopedDownlineIds(me);
    const b = periodBounds();

    const userScope = scopedIds === null ? {} : { id: scopeIn(scopedIds) };
    const [daiLy, ctv, customer, newToday, newMonth] = await Promise.all([
      User.count({ where: { ...userScope, agent_role: 'dai_ly' } }),
      User.count({ where: { ...userScope, agent_role: 'ctv' } }),
      User.count({ where: { ...userScope, agent_role: 'customer' } }),
      User.count({ where: { ...userScope, created_at: { [Op.gte]: b.startOfDay } } }),
      User.count({ where: { ...userScope, created_at: { [Op.gte]: b.startOfMonth } } }),
    ]);
    const [custNewToday, custNewMonth] = await Promise.all([
      User.count({ where: { ...userScope, agent_role: 'customer', created_at: { [Op.gte]: b.startOfDay } } }),
      User.count({ where: { ...userScope, agent_role: 'customer', created_at: { [Op.gte]: b.startOfMonth } } }),
    ]);

    const salesOf = async (ids) => {
      const [today, week, month, quarter, year, total] = await Promise.all([
        sumPaidOrders(ids, { from: b.startOfDay }),
        sumPaidOrders(ids, { from: b.startOfWeek }),
        sumPaidOrders(ids, { from: b.startOfMonth }),
        sumPaidOrders(ids, { from: b.startOfQuarter }),
        sumPaidOrders(ids, { from: b.startOfYear }),
        sumPaidOrders(ids),
      ]);
      return { today, week, month, quarter, year, total };
    };
    const [personal, team] = await Promise.all([
      salesOf([me.id]),
      salesOf(scopedIds),
    ]);

    const [cProvisional, cAwaiting, cApproved, cPaid, cPaidMonth] = await Promise.all([
      CommissionLog.sum('amount', { where: { to_user_id: me.id, status: 'provisional' } }),
      CommissionLog.sum('amount', { where: { to_user_id: me.id, status: 'awaiting_approval' } }),
      CommissionLog.sum('amount', { where: { to_user_id: me.id, status: 'approved' } }),
      CommissionLog.sum('amount', { where: { to_user_id: me.id, status: 'paid' } }),
      CommissionLog.sum('amount', { where: { to_user_id: me.id, status: 'paid', created_at: { [Op.gte]: b.startOfMonth } } }),
    ]);
    const byStatus = {
      provisional: Number(cProvisional) || 0,
      awaiting_approval: Number(cAwaiting) || 0,
      approved: Number(cApproved) || 0,
      paid: Number(cPaid) || 0,
    };
    const receivedTotal = byStatus.paid;

    return res.json({
      success: true,
      data: {
        people: {
          dai_ly: daiLy, ctv, customer, total_members: daiLy + ctv + customer,
          new_today: newToday, new_this_month: newMonth,
        },
        customers: { total: customer, new_today: custNewToday, new_this_month: custNewMonth },
        sales: { personal, team },
        commission: {
          received_total: receivedTotal,
          received_this_month: Number(cPaidMonth) || 0,
          by_status: byStatus,
        },
      },
    });
  } catch (error) {
    console.error('getNetworkDashboard error:', error);
    return res.status(500).json({ success: false, message: 'Lỗi server khi lấy dashboard' });
  }
};

export const getNetworkCustomers = async (req, res) => {
  try {
    const me = await loadMe(req);
    if (!me) return res.status(401).json({ success: false, message: 'Không xác thực user' });
    const scopedIds = await getScopedDownlineIds(me);
    const page = toPosInt(req.query.page) || 1;
    const limit = Math.min(toPosInt(req.query.limit) || 20, 100);

    const where = { agent_role: 'customer' };
    if (scopedIds !== null) where.id = scopeIn(scopedIds);
    if (req.query.q && String(req.query.q).trim()) {
      const kw = `%${String(req.query.q).trim()}%`;
      where[Op.or] = [{ full_name: { [Op.like]: kw } }, { phone: { [Op.like]: kw } }];
    }

    const { count, rows } = await User.findAndCountAll({
      where,
      attributes: ['id', 'full_name', 'phone', 'email', 'referred_by', 'is_active', 'created_at'],
      order: [['created_at', 'DESC']],
      limit, offset: (page - 1) * limit, raw: true,
    });

    const ids = rows.map((r) => r.id);
    const refIds = [...new Set(rows.map((r) => r.referred_by).filter(Boolean))];
    const [salesSums, referrers] = await Promise.all([
      ids.length ? UserSales.findAll({
        where: { user_id: ids, type: 'purchase' },
        attributes: ['user_id', [sequelize.fn('SUM', sequelize.col('amount')), 'total']],
        group: ['user_id'], raw: true,
      }) : [],
      refIds.length ? User.findAll({ where: { id: refIds }, attributes: ['id', 'full_name'], raw: true }) : [],
    ]);
    const salesMap = Object.fromEntries(salesSums.map((r) => [r.user_id, Number(r.total)]));
    const refMap = Object.fromEntries(referrers.map((r) => [r.id, r.full_name]));

    return res.json({
      success: true,
      data: {
        customers: rows.map((r) => ({
          ...r,
          total_sales: salesMap[r.id] || 0,
          referrer_name: refMap[r.referred_by] || null,
        })),
        pagination: { currentPage: page, totalItems: count, totalPages: Math.ceil(count / limit), itemsPerPage: limit },
      },
    });
  } catch (error) {
    console.error('getNetworkCustomers error:', error);
    return res.status(500).json({ success: false, message: 'Lỗi server khi lấy khách hàng' });
  }
};

const buildCommissionWhere = async (me, query) => {
  const scopedIds = await getScopedDownlineIds(me);
  const where = {};
  if (scopedIds !== null) where.to_user_id = scopeIn(scopedIds, [me.id]);

  if (query.member_id) {
    const mid = toPosInt(query.member_id);
    if (!mid) return { error: 'member_id không hợp lệ' };
    if (!(await isMemberInScope(me, mid))) return { error: 'Thành viên không thuộc hệ thống của bạn' };
    where.to_user_id = mid;
  }
  if (query.level !== undefined && query.level !== '') {
    const lv = Number(query.level);
    if (!Number.isInteger(lv) || lv < 0) return { error: 'level không hợp lệ' };
    where.level = lv;
  }
  const createdAt = {};
  let hasRange = false;
  if (query.from) { createdAt[Op.gte] = new Date(query.from); hasRange = true; }
  if (query.to) { const d = new Date(query.to); d.setHours(23, 59, 59, 999); createdAt[Op.lte] = d; hasRange = true; }
  if (hasRange) where.created_at = createdAt;
  return { where };
};

const hydrateCommissionRows = async (rows) => {
  const userIds = [...new Set(rows.flatMap((r) => [r.from_user_id, r.to_user_id]).filter(Boolean))];
  const orderIds = [...new Set(rows.map((r) => r.order_id).filter(Boolean))];
  const [users, orders] = await Promise.all([
    userIds.length ? User.findAll({ where: { id: userIds }, attributes: ['id', 'full_name', 'phone'], raw: true }) : [],
    orderIds.length ? Order.findAll({ where: { id: orderIds }, attributes: ['id', 'order_no', 'total_amount'], raw: true }) : [],
  ]);
  const uMap = Object.fromEntries(users.map((u) => [u.id, u]));
  const oMap = Object.fromEntries(orders.map((o) => [o.id, o]));
  return rows.map((r) => {
    let meta = r.calculated_meta || {};
    if (typeof meta === 'string') {
      try { meta = JSON.parse(meta); } catch { meta = {}; }
    }
    return {
      id: r.id,
      created_at: r.created_at,
      order_id: r.order_id,
      order_no: oMap[r.order_id]?.order_no || null,
      order_total: Number(oMap[r.order_id]?.total_amount) || null,
      buyer: uMap[r.from_user_id] ? { id: r.from_user_id, full_name: uMap[r.from_user_id].full_name } : null,
      recipient: uMap[r.to_user_id] ? { id: r.to_user_id, full_name: uMap[r.to_user_id].full_name } : null,
      level: r.level,
      percent: meta.percent ?? null,
      amount: Number(r.amount) || 0,
      status: r.status || 'paid',
    };
  });
};

export const getCommissionReport = async (req, res) => {
  try {
    const me = await loadMe(req);
    if (!me) return res.status(401).json({ success: false, message: 'Không xác thực user' });
    const built = await buildCommissionWhere(me, req.query);
    if (built.error) return res.status(400).json({ success: false, message: built.error });

    const page = toPosInt(req.query.page) || 1;
    const limit = Math.min(toPosInt(req.query.limit) || 20, 100);

    const { count, rows } = await CommissionLog.findAndCountAll({
      where: built.where,
      order: [['created_at', 'DESC']],
      limit, offset: (page - 1) * limit, raw: true,
    });
    const totalAmount = Number(await CommissionLog.sum('amount', { where: built.where })) || 0;

    return res.json({
      success: true,
      data: {
        rows: await hydrateCommissionRows(rows),
        summary: { total_amount: totalAmount, count },
        pagination: { currentPage: page, totalItems: count, totalPages: Math.ceil(count / limit), itemsPerPage: limit },
      },
    });
  } catch (error) {
    console.error('getCommissionReport error:', error);
    return res.status(500).json({ success: false, message: 'Lỗi server khi lấy báo cáo hoa hồng' });
  }
};

export const getSalesReport = async (req, res) => {
  try {
    const me = await loadMe(req);
    if (!me) return res.status(401).json({ success: false, message: 'Không xác thực user' });
    const scopedIds = await getScopedDownlineIds(me);
    const groupBy = ['member', 'product', 'period'].includes(req.query.group_by) ? req.query.group_by : 'member';

    const dateWhere = {};
    let hasDate = false;
    if (req.query.from) { dateWhere[Op.gte] = new Date(req.query.from); hasDate = true; }
    if (req.query.to) { const d = new Date(req.query.to); d.setHours(23, 59, 59, 999); dateWhere[Op.lte] = d; hasDate = true; }

    const orderScopeWhere = {
      status: { [Op.in]: PAID_ORDER_STATUSES },
      ...(scopedIds === null ? {} : { user_id: scopeIn(scopedIds, [me.id]) }),
      ...(hasDate ? { created_at: dateWhere } : {}),
    };

    if (groupBy === 'member') {
      const rows = await Order.findAll({
        where: orderScopeWhere,
        attributes: ['user_id', [sequelize.fn('SUM', sequelize.col('total_amount')), 'total'], [sequelize.fn('COUNT', sequelize.col('id')), 'txns']],
        group: ['user_id'], order: [[sequelize.literal('total'), 'DESC']], limit: 200, raw: true,
      });
      const users = await User.findAll({ where: { id: rows.map((r) => r.user_id) }, attributes: ['id', 'full_name', 'agent_role', 'phone'], raw: true });
      const uMap = Object.fromEntries(users.map((u) => [u.id, u]));
      return res.json({
        success: true,
        data: {
          group_by: 'member',
          rows: rows.map((r) => ({
            user_id: r.user_id, full_name: uMap[r.user_id]?.full_name || '?',
            agent_role: uMap[r.user_id]?.agent_role, phone: uMap[r.user_id]?.phone,
            total: Number(r.total) || 0, txns: Number(r.txns) || 0,
          })),
        },
      });
    }

    if (groupBy === 'period') {
      const rows = await Order.findAll({
        where: orderScopeWhere,
        attributes: [
          [sequelize.fn('DATE_FORMAT', sequelize.col('created_at'), '%Y-%m'), 'period'],
          [sequelize.fn('SUM', sequelize.col('total_amount')), 'total'],
        ],
        group: [sequelize.literal('period')], order: [[sequelize.literal('period'), 'ASC']], raw: true,
      });
      return res.json({ success: true, data: { group_by: 'period', rows: rows.map((r) => ({ period: r.period, total: Number(r.total) || 0 })) } });
    }

    const orderWhere = { status: { [Op.in]: PAID_ORDER_STATUSES } };
    if (scopedIds === null) {  } else { orderWhere.user_id = scopeIn(scopedIds, [me.id]); }
    if (hasDate) orderWhere.created_at = dateWhere;
    const orders = await Order.findAll({ where: orderWhere, attributes: ['id'], raw: true });
    const orderIds = orders.map((o) => o.id);
    if (orderIds.length === 0) return res.json({ success: true, data: { group_by: 'product', rows: [] } });

    const items = await OrderItem.findAll({
      where: { order_id: orderIds },
      attributes: [
        'source_product_id',
        [sequelize.fn('SUM', sequelize.col('quantity')), 'qty'],
        [sequelize.fn('SUM', sequelize.col('total_price')), 'revenue'],
      ],
      group: ['source_product_id'], order: [[sequelize.literal('revenue'), 'DESC']], raw: true,
    });
    const prodIds = items.map((i) => i.source_product_id).filter(Boolean);
    const products = prodIds.length ? await Product.findAll({ where: { id: prodIds }, attributes: ['id', 'name', 'name_en'], raw: true }) : [];
    const pMap = Object.fromEntries(products.map((p) => [p.id, p]));
    return res.json({
      success: true,
      data: {
        group_by: 'product',
        rows: items.map((i) => ({
          product_id: i.source_product_id,
          name: pMap[i.source_product_id]?.name || 'N/A',
          name_en: pMap[i.source_product_id]?.name_en || null,
          quantity: Number(i.qty) || 0,
          revenue: Number(i.revenue) || 0,
        })),
      },
    });
  } catch (error) {
    console.error('getSalesReport error:', error);
    return res.status(500).json({ success: false, message: 'Lỗi server khi lấy báo cáo doanh số' });
  }
};

export const exportNetworkReport = async (req, res) => {
  try {
    const me = await loadMe(req);
    if (!me) return res.status(401).json({ success: false, message: 'Không xác thực user' });
    const report = ['commission', 'members', 'customers'].includes(req.query.report) ? req.query.report : 'commission';
    const scopedIds = await getScopedDownlineIds(me);
    logAudit('report.export', me.id, `report:${report}`, { report, from: req.query.from || null, to: req.query.to || null, ip: clientIp(req) });

    const wb = new ExcelJS.Workbook();
    const money = (v) => Number(v) || 0;
    const roleLabel = { customer: 'Khách hàng', ctv: 'CTV', dai_ly: 'Đại lý', tong_dai_ly: 'Tổng đại lý' };

    if (report === 'commission') {
      const built = await buildCommissionWhere(me, req.query);
      if (built.error) return res.status(400).json({ success: false, message: built.error });
      const rows = await CommissionLog.findAll({ where: built.where, order: [['created_at', 'DESC']], limit: 10000, raw: true });
      const data = await hydrateCommissionRows(rows);
      const ws = wb.addWorksheet('Hoa hồng');
      ws.columns = [
        { header: 'Mã GD', key: 'id', width: 10 },
        { header: 'Ngày', key: 'date', width: 20 },
        { header: 'Mã đơn', key: 'order_no', width: 20 },
        { header: 'Người mua', key: 'buyer', width: 24 },
        { header: 'Người nhận HH', key: 'recipient', width: 24 },
        { header: 'Cấp', key: 'level', width: 8 },
        { header: 'Tỷ lệ (%)', key: 'percent', width: 10 },
        { header: 'Giá trị đơn', key: 'order_total', width: 16 },
        { header: 'Tiền HH', key: 'amount', width: 16 },
        { header: 'Trạng thái', key: 'status', width: 14 },
      ];
      data.forEach((r) => ws.addRow({
        id: r.id, date: r.created_at ? new Date(r.created_at).toLocaleString('vi-VN') : '',
        order_no: r.order_no || '', buyer: r.buyer?.full_name || '', recipient: r.recipient?.full_name || '',
        level: r.level, percent: r.percent ?? '', order_total: money(r.order_total), amount: money(r.amount), status: r.status,
      }));
      ws.getColumn('order_total').numFmt = '#,##0';
      ws.getColumn('amount').numFmt = '#,##0';
    } else if (report === 'members' || report === 'customers') {
      const where = report === 'customers' ? { agent_role: 'customer' } : {};
      if (scopedIds !== null) where.id = scopeIn(scopedIds);
      const users = await User.findAll({
        where, attributes: ['id', 'full_name', 'phone', 'email', 'agent_role', 'is_active', 'created_at'],
        order: [['created_at', 'DESC']], limit: 10000, raw: true,
      });
      const salesSums = users.length ? await UserSales.findAll({
        where: { user_id: users.map((u) => u.id), type: 'purchase' },
        attributes: ['user_id', [sequelize.fn('SUM', sequelize.col('amount')), 'total']], group: ['user_id'], raw: true,
      }) : [];
      const sMap = Object.fromEntries(salesSums.map((r) => [r.user_id, Number(r.total)]));
      const ws = wb.addWorksheet(report === 'customers' ? 'Khách hàng' : 'Nhân sự');
      ws.columns = [
        { header: 'ID', key: 'id', width: 8 },
        { header: 'Họ tên', key: 'name', width: 26 },
        { header: 'SĐT', key: 'phone', width: 16 },
        { header: 'Email', key: 'email', width: 28 },
        { header: 'Cấp bậc', key: 'role', width: 14 },
        { header: 'Trạng thái', key: 'active', width: 12 },
        { header: 'Doanh số', key: 'sales', width: 16 },
        { header: 'Ngày tham gia', key: 'created', width: 20 },
      ];
      users.forEach((u) => ws.addRow({
        id: u.id, name: u.full_name, phone: u.phone || '', email: u.email || '',
        role: roleLabel[u.agent_role] || u.agent_role, active: u.is_active ? 'Hoạt động' : 'Ngừng',
        sales: sMap[u.id] || 0, created: u.created_at ? new Date(u.created_at).toLocaleString('vi-VN') : '',
      }));
      ws.getColumn('sales').numFmt = '#,##0';
    }

    const ws0 = wb.worksheets[0];
    ws0.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
    ws0.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1F7A3D' } };

    const fname = `network-${report}-${new Date().toISOString().slice(0, 10)}.xlsx`;
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${fname}"`);
    await wb.xlsx.write(res);
    res.end();
  } catch (error) {
    console.error('exportNetworkReport error:', error);
    if (!res.headersSent) res.status(500).json({ success: false, message: 'Lỗi server khi xuất báo cáo' });
  }
};
