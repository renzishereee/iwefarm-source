import { Op } from 'sequelize';
import { sequelize } from '../config/database.js';
import { User, Referral, UserSales, CommissionLog, AuditLog, Rank } from '../models/index.js';
import { getScopeSpec, getScopedDownlineIds, isMemberInScope } from '../services/NetworkScopeService.js';
import { sumPaidOrders } from '../services/NetworkSalesService.js';
import { ReferralService } from '../services/ReferralService.js';

const AGENT_ROLES = ['customer', 'ctv', 'dai_ly', 'tong_dai_ly'];

const toPosInt = (v) => {
  const n = Number(v);
  return Number.isInteger(n) && n > 0 ? n : null;
};

const loadMe = (req) =>
  User.findOne({
    where: { id: req.user.id },
    attributes: ['id', 'role', 'agent_role', 'full_name', 'avatar_url'],
    raw: true,
  });

const NODE_ATTRS = [
  'id', 'full_name', 'phone', 'avatar_url', 'agent_role', 'rank_id',
  'is_active', 'referred_by', 'referral_code', 'created_at',
];

const decorateNodes = async (nodes, meId) => {
  const ids = nodes.map((n) => n.id);
  if (ids.length === 0) return [];
  const [childCounts, salesSums, commSums] = await Promise.all([
    User.findAll({
      where: { referred_by: ids },
      attributes: ['referred_by', [sequelize.fn('COUNT', sequelize.col('id')), 'cnt']],
      group: ['referred_by'],
      raw: true,
    }),
    UserSales.findAll({
      where: { user_id: ids, type: 'purchase' },
      attributes: ['user_id', [sequelize.fn('SUM', sequelize.col('amount')), 'total']],
      group: ['user_id'],
      raw: true,
    }),
    CommissionLog.findAll({
      where: { from_user_id: ids, to_user_id: meId },
      attributes: ['from_user_id', [sequelize.fn('SUM', sequelize.col('amount')), 'total']],
      group: ['from_user_id'],
      raw: true,
    }),
  ]);
  const countMap = Object.fromEntries(childCounts.map((r) => [r.referred_by, Number(r.cnt)]));
  const salesMap = Object.fromEntries(salesSums.map((r) => [r.user_id, Number(r.total)]));
  const commMap = Object.fromEntries(commSums.map((r) => [r.from_user_id, Number(r.total)]));
  return nodes.map((n) => ({
    ...n,
    children_count: countMap[n.id] || 0,
    personal_sales: salesMap[n.id] || 0,
    commission_to_me: commMap[n.id] || 0,
  }));
};

export const getNetworkTree = async (req, res) => {
  try {
    const me = await loadMe(req);
    if (!me) return res.status(401).json({ success: false, message: 'Không xác thực user' });

    const { q, agent_role, is_active } = req.query;
    const page = toPosInt(req.query.page) || 1;
    const limit = Math.min(toPosInt(req.query.limit) || 50, 100);
    const offset = (page - 1) * limit;

    const scopedIds = await getScopedDownlineIds(me);

    const baseFilter = {};
    if (agent_role) {
      if (!AGENT_ROLES.includes(agent_role)) {
        return res.status(400).json({ success: false, message: 'agent_role không hợp lệ' });
      }
      baseFilter.agent_role = agent_role;
    }
    if (is_active !== undefined) baseFilter.is_active = is_active === 'true';

    if (q && String(q).trim()) {
      const kw = `%${String(q).trim()}%`;
      const where = {
        ...baseFilter,
        [Op.or]: [{ full_name: { [Op.like]: kw } }, { phone: { [Op.like]: kw } }],
      };
      if (scopedIds) where.id = scopedIds.length ? scopedIds : [0];
      const { count, rows } = await User.findAndCountAll({
        where, attributes: NODE_ATTRS, limit, offset, order: [['created_at', 'DESC']], raw: true,
      });
      const levels = await Referral.findAll({
        where: { referrer_id: me.id, referred_id: rows.map((r) => r.id) },
        attributes: ['referred_id', 'level'],
        raw: true,
      });
      const levelMap = Object.fromEntries(levels.map((r) => [r.referred_id, r.level]));
      const matches = (await decorateNodes(rows, me.id)).map((n) => ({
        ...n, level_from_viewer: levelMap[n.id] ?? null,
      }));
      return res.json({
        success: true,
        data: {
          mode: 'search',
          matches,
          pagination: { currentPage: page, totalItems: count, totalPages: Math.ceil(count / limit), itemsPerPage: limit },
        },
      });
    }

    const parentId = toPosInt(req.query.parent_id) || me.id;
    if (parentId !== me.id && !(await isMemberInScope(me, parentId))) {
      return res.status(403).json({ success: false, message: 'Thành viên không thuộc hệ thống của bạn' });
    }

    const where = { ...baseFilter, referred_by: parentId };
    if (scopedIds) where.id = scopedIds.length ? scopedIds : [0];

    const { count, rows } = await User.findAndCountAll({
      where, attributes: NODE_ATTRS, limit, offset, order: [['created_at', 'DESC']], raw: true,
    });

    let parentLevel = 0;
    if (parentId !== me.id) {
      const rel = await Referral.findOne({
        where: { referrer_id: me.id, referred_id: parentId }, attributes: ['level'], raw: true,
      });
      parentLevel = rel ? Number(rel.level) : null;
    }
    const childLevel = parentLevel === null ? null : parentLevel + 1;
    const spec = getScopeSpec(me);

    let children = await decorateNodes(rows, me.id);
    children = children.map((n) => ({
      ...n,
      level_from_viewer: childLevel,
      children_count: spec.maxLevel && childLevel !== null && childLevel >= spec.maxLevel ? 0 : n.children_count,
    }));

    let viewer;
    if (parentId === me.id) {
      viewer = {
        id: me.id, full_name: me.full_name, avatar_url: me.avatar_url,
        agent_role: me.agent_role, direct_children_count: count,
      };
    }

    return res.json({
      success: true,
      data: {
        mode: 'children',
        parent_id: parentId,
        ...(viewer ? { viewer } : {}),
        children,
        pagination: { currentPage: page, totalItems: count, totalPages: Math.ceil(count / limit), itemsPerPage: limit },
      },
    });
  } catch (error) {
    console.error('getNetworkTree error:', error);
    return res.status(500).json({ success: false, message: 'Lỗi server khi lấy cây hệ thống' });
  }
};

export const getMemberSummary = async (req, res) => {
  try {
    const me = await loadMe(req);
    if (!me) return res.status(401).json({ success: false, message: 'Không xác thực user' });

    const memberId = toPosInt(req.params.id);
    if (!memberId) return res.status(400).json({ success: false, message: 'id không hợp lệ' });
    if (!(await isMemberInScope(me, memberId))) {
      return res.status(403).json({ success: false, message: 'Thành viên không thuộc hệ thống của bạn' });
    }

    const member = await User.findOne({
      where: { id: memberId },
      attributes: [...NODE_ATTRS, 'email'],
      raw: true,
    });
    if (!member) return res.status(404).json({ success: false, message: 'Không tìm thấy thành viên' });

    const now = new Date();
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfYear = new Date(now.getFullYear(), 0, 1);
    const ids = [memberId];
    const [total, today, thisMonth, thisYear, commissionEarned, commissionToMe, f1Count, rank] = await Promise.all([
      UserSales.sum('amount', { where: { user_id: memberId, type: 'purchase' } }),
      sumPaidOrders(ids, { from: startOfDay }),
      sumPaidOrders(ids, { from: startOfMonth }),
      sumPaidOrders(ids, { from: startOfYear }),
      CommissionLog.sum('amount', { where: { to_user_id: memberId } }),
      CommissionLog.sum('amount', { where: { from_user_id: memberId, to_user_id: me.id } }),
      Referral.count({ where: { referrer_id: memberId, level: 1 } }),
      member.rank_id ? Rank.findByPk(member.rank_id, { attributes: ['id', 'name', 'level'], raw: true }) : null,
    ]);

    return res.json({
      success: true,
      data: {
        member: { ...member, rank },
        personal_sales: {
          today: Number(today) || 0,
          this_month: Number(thisMonth) || 0,
          this_year: Number(thisYear) || 0,
          total: Number(total) || 0,
        },
        commission: {
          member_earned_total: Number(commissionEarned) || 0,
          i_received_from_member: Number(commissionToMe) || 0,
        },
        f1_count: f1Count || 0,
      },
    });
  } catch (error) {
    console.error('getMemberSummary error:', error);
    return res.status(500).json({ success: false, message: 'Lỗi server khi lấy thông tin thành viên' });
  }
};

export const updateMemberRole = async (req, res) => {
  try {
    const me = await loadMe(req);
    if (!me) return res.status(401).json({ success: false, message: 'Không xác thực user' });

    const targetId = toPosInt(req.params.id);
    const { agent_role } = req.body || {};
    if (!targetId) return res.status(400).json({ success: false, message: 'id không hợp lệ' });
    if (!AGENT_ROLES.includes(agent_role)) {
      return res.status(400).json({ success: false, message: `agent_role phải là: ${AGENT_ROLES.join(', ')}` });
    }
    if (targetId === me.id) {
      return res.status(400).json({ success: false, message: 'Không thể tự đổi cấp của chính mình' });
    }

    const isAdmin = ['admin', 'staff'].includes(me.role);
    if (!isAdmin) {
      if (me.agent_role !== 'tong_dai_ly') {
        return res.status(403).json({ success: false, message: 'Chỉ Admin hoặc Tổng đại lý được gán cấp' });
      }
      if (agent_role === 'tong_dai_ly') {
        return res.status(403).json({ success: false, message: 'Tổng đại lý không thể gán cấp Tổng đại lý (chỉ Admin)' });
      }
      if (!(await isMemberInScope(me, targetId))) {
        return res.status(403).json({ success: false, message: 'Thành viên không thuộc hệ thống của bạn' });
      }
    }

    const target = await User.findByPk(targetId);
    if (!target) return res.status(404).json({ success: false, message: 'Không tìm thấy thành viên' });

    const from = target.agent_role;
    await target.update({ agent_role, agent_role_updated_at: new Date() });
    await AuditLog.create({
      action: 'agent_role.update',
      actor_id: me.id,
      target: `user:${targetId}`,
      meta: { from, to: agent_role },
    });

    return res.json({
      success: true,
      data: { id: targetId, agent_role },
      message: 'Đã cập nhật cấp kinh doanh',
    });
  } catch (error) {
    console.error('updateMemberRole error:', error);
    return res.status(500).json({ success: false, message: 'Lỗi server khi cập nhật cấp kinh doanh' });
  }
};

export const changeMemberReferrer = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const me = await loadMe(req);
    if (!me) {
      await t.rollback();
      return res.status(401).json({ success: false, message: 'Không xác thực user' });
    }
    if (!['admin', 'staff'].includes(me.role)) {
      await t.rollback();
      return res.status(403).json({ success: false, message: 'Chỉ Admin được đổi người giới thiệu' });
    }
    const targetId = toPosInt(req.params.id);
    if (!targetId) {
      await t.rollback();
      return res.status(400).json({ success: false, message: 'id không hợp lệ' });
    }

    const { referral_code, referrer_id } = req.body || {};
    let newReferrer = null;
    if (referrer_id) {
      newReferrer = await User.findByPk(toPosInt(referrer_id), { transaction: t });
    } else if (referral_code) {
      const code = String(referral_code).trim().toUpperCase();
      newReferrer = await User.findOne({
        where: sequelize.where(sequelize.fn('UPPER', sequelize.col('referral_code')), code),
        transaction: t,
      });
    }
    if (!newReferrer) {
      await t.rollback();
      return res.status(404).json({ success: false, message: 'Không tìm thấy người giới thiệu (mã hoặc ID không đúng)' });
    }

    const target = await User.findByPk(targetId, { transaction: t });
    if (!target) {
      await t.rollback();
      return res.status(404).json({ success: false, message: 'Không tìm thấy thành viên' });
    }
    if (Number(newReferrer.id) === Number(target.id)) {
      await t.rollback();
      return res.status(400).json({ success: false, message: 'Không thể tự giới thiệu chính mình' });
    }
    if (await ReferralService.isInDownline(target.id, newReferrer.id, t)) {
      await t.rollback();
      return res.status(400).json({ success: false, message: 'Người giới thiệu mới đang thuộc tuyến dưới của thành viên (gây vòng lặp)' });
    }

    const from = target.referred_by;
    await target.update({ referred_by: newReferrer.id, parent_id: newReferrer.id }, { transaction: t });
    await ReferralService.rebuildSubtree(target.id, t);
    await AuditLog.create({
      action: 'referral.admin_change',
      actor_id: me.id,
      target: `user:${targetId}`,
      meta: { from, to: newReferrer.id },
    }, { transaction: t });
    await t.commit();

    return res.json({
      success: true,
      data: {
        id: targetId,
        referred_by: newReferrer.id,
        referrer_name: newReferrer.full_name,
        referrer_code: newReferrer.referral_code,
      },
      message: 'Đã đổi người giới thiệu và cập nhật cây hệ thống',
    });
  } catch (error) {
    await t.rollback();
    console.error('changeMemberReferrer error:', error);
    return res.status(500).json({ success: false, message: 'Lỗi server khi đổi người giới thiệu' });
  }
};
