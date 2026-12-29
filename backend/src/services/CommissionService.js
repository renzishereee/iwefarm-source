import { CommissionLevel } from '../models/CommissionLevel.js';
import { User, UserSales, Referral, Setting, Wallet, Transaction, CommissionLog, CommissionPaymentBatch, Product, ProcessedGinsengProduct, MasterWalletLog, OrderItem } from '../models/index.js';
import { Op } from 'sequelize';
import { sequelize } from '../config/database.js';
import {NotificationService} from './NotificationService.js';
import { sendAndPersistToUser } from '../helpers/notificationHelper.js';
import Big from 'big.js';


const formatCurrency = (amount) => new Intl.NumberFormat('vi-VN', {
  style: 'currency',
  currency: 'VND'
}).format(Number(amount) || 0);

const getUserDisplayName = (user) => user?.full_name || user?.email || user?.phone || `User #${user?.id}`;

const sendNotification = async (templateType, transaction, user, n = 0, context = {}) => {
  try {
    const notificationTemplate = NotificationService.createNotificationTemplate(templateType, {
      transactionId: transaction.id,
      amount: formatCurrency(transaction.amount),
      n: n,
      level: n,
      orderId: context.orderId,
      orderNo: context.orderNo,
      fromUserId: context.fromUserId,
      fromUserName: context.fromUserName,
      toUserId: user.id,
      toUserName: getUserDisplayName(user),
      productName: context.productName,
      productNameEn: context.productNameEn,
      totalOrderAmount: context.totalOrderAmount,
      commissionLabel: context.commissionLabel,
    });

    if (notificationTemplate) {
      await sendAndPersistToUser(user.id, notificationTemplate);
    }
  } catch (error) {
    console.error('Send order created notification error:', error);
  }
};



export const CommissionService = {
  async getMasterWallet(transaction = null) {
    let masterWallet = await Wallet.findOne({ where: { type: 'master' }, transaction, lock: transaction ? transaction.LOCK.UPDATE : undefined });
    if (!masterWallet) {
      masterWallet = await Wallet.create({ 
        type: 'master', 
        balance: 0,
        user_id: null
      }, transaction ? { transaction } : {});
    }
    return masterWallet;
  },

  async logMasterWalletTransaction(masterWallet, transactionType, amount, reason, relatedData = {}) {
    try {
      console.log(`🔍 [CALL logMasterWalletTransaction] transactionType=${transactionType}, amount=${amount}, reason=${reason}`);
      
      const balanceAfter = new Big(masterWallet.balance.toString());
      const balanceBefore = balanceAfter.plus(new Big(amount.toString())).toString();
      
      console.log(`📊 [Before create log] balanceBefore=${balanceBefore}, balanceAfter=${balanceAfter.toString()}`);
      
      const relCommissionIds = Array.isArray(relatedData.relatedCommissionLogIds)
        ? relatedData.relatedCommissionLogIds.map((id) => (Number.isNaN(Number(id)) ? id : Number(id)))
        : null;
      const relatedCommissionValue = relCommissionIds ? JSON.stringify(relCommissionIds) : null;

      const logData = {
        wallet_id: masterWallet.id,
        transaction_type: transactionType,
        amount: Number(amount),
        balance_before: Number(balanceBefore),
        balance_after: Number(balanceAfter.toString()),
        reason: reason,
        related_user_id: relatedData.relatedUserId || null,
        related_order_id: relatedData.relatedOrderId || null,
        related_commission_log_ids: relatedCommissionValue,
        created_by: relatedData.createdBy || null,
        notes: relatedData.notes || null
      };
      
      console.log(`📝 [Log data to insert]`, logData);
      
      await MasterWalletLog.create(logData, { transaction: relatedData.transaction || undefined });
      
      console.log(`✅ [MasterWallet Log] ${transactionType} - Amount: ${amount}, Reason: ${reason}, BalanceBefore: ${balanceBefore}, BalanceAfter: ${balanceAfter.toString()}`);
    } catch (error) {
      console.error('❌ Error logging master wallet transaction:', error.message, error);
    }
  },

  async isWorkflowEnabled(transaction = null) {
    try {
      const s = await Setting.findOne({ where: { key: 'commission_workflow_enabled' }, transaction });
      return String(s?.value).toLowerCase() === 'true';
    } catch (e) {
      return false;
    }
  },

  async _payCommission(t, masterWallet, recipient, amount, opts = {}) {
    if (Number(masterWallet.balance) < amount) {
      console.warn(`⚠️ [Commission] Ví tổng không đủ (cần ${amount}, còn ${masterWallet.balance}) cho user ${recipient.id} — bỏ qua.`);
      return { paid: false };
    }
    await masterWallet.decrement('balance', { by: amount, transaction: t });
    await masterWallet.reload({ transaction: t });

    let wallet = await Wallet.findOne({ where: { user_id: recipient.id, type: 'user' }, transaction: t, lock: t.LOCK.UPDATE });
    if (wallet) {
      await wallet.increment('balance', { by: amount, transaction: t });
      await wallet.reload({ transaction: t });
    } else {
      wallet = await Wallet.create({ user_id: recipient.id, balance: amount, type: 'user' }, { transaction: t });
    }

    const txn = await Transaction.create({
      wallet_id: wallet.id,
      user_id: recipient.id,
      type: 'commission',
      fluctuation_type: 'increase',
      amount,
      balance_after: wallet.balance,
      status: 'completed',
      note: opts.note || 'Hoa hồng',
      note_en: opts.noteEn || 'Commission',
      created_at: new Date(),
      updated_at: new Date(),
    }, { transaction: t });

    await this.logMasterWalletTransaction(
      masterWallet, 'commission_distribute', amount,
      opts.masterReason || `Chi hoa hồng cho user ${recipient.id}`,
      {
        relatedUserId: recipient.id,
        relatedOrderId: opts.orderId || null,
        relatedCommissionLogIds: opts.commissionLogId ? [opts.commissionLogId] : null,
        createdBy: opts.createdBy || null,
        notes: opts.masterNotes || null,
        transaction: t,
      },
    );

    if (opts.notify) {
      sendNotification(opts.notify.type, txn, recipient, opts.notify.level || 0, opts.notify.context || {});
    }
    return { paid: true, transactionId: txn.id };
  },

  async payApprovedCommissions(logIds, { createdBy, note } = {}) {
    const t = await sequelize.transaction();
    try {
      const ids = (logIds || []).map(Number).filter(Boolean);
      if (ids.length === 0) { await t.commit(); return { success: true, batchId: null, paid: 0, skipped: 0, total: 0 }; }

      const logs = await CommissionLog.findAll({
        where: { id: ids, status: 'approved' }, transaction: t, lock: t.LOCK.UPDATE,
      });
      if (logs.length === 0) { await t.commit(); return { success: true, batchId: null, paid: 0, skipped: 0, total: 0 }; }

      const masterWallet = await this.getMasterWallet(t);
      const batch = await CommissionPaymentBatch.create(
        { note: note || null, created_by: createdBy || null, status: 'paid', paid_at: new Date() },
        { transaction: t },
      );

      let paid = 0, skipped = 0, total = 0;
      for (const log of logs) {
        const recipient = await User.findByPk(log.to_user_id, { transaction: t });
        if (!recipient) { skipped++; continue; }
        const res = await this._payCommission(t, masterWallet, recipient, Number(log.amount), {
          note: 'Hoa hồng (chi đợt)', noteEn: 'Commission payout',
          orderId: log.order_id, commissionLogId: log.id, createdBy,
          masterReason: `Chi đợt hoa hồng #${batch.id} cho user ${recipient.id}`,
          masterNotes: `Batch #${batch.id}, log #${log.id}, đơn ${log.order_id || 'N/A'}`,
          notify: {
            type: log.level === 0 ? 'COMMISSION_DIRECT' : 'COMMISSION_FN',
            level: log.level,
            context: { orderId: log.order_id, commissionLabel: log.level === 0 ? 'Khuyến mại trực tiếp' : 'Thưởng giới thiệu' },
          },
        });
        if (res.paid) {
          await log.update({ status: 'paid', paid_at: new Date(), payment_batch_id: batch.id }, { transaction: t });
          paid++; total += Number(log.amount);
        } else {
          skipped++;
        }
      }
      await batch.update({ total_amount: total, item_count: paid }, { transaction: t });
      await t.commit();
      return { success: true, batchId: batch.id, paid, skipped, total };
    } catch (error) {
      if (t && !t.finished) { try { await t.rollback(); } catch (e) {} }
      console.error('❌ payApprovedCommissions failed, rolled back:', error);
      return { success: false, error: error.message };
    }
  },

  async getMonthlyRecruitBonusSummary(accrualMonth, { includePaid = false } = {}) {
    const statuses = includePaid ? ['awaiting_approval', 'approved', 'paid'] : ['awaiting_approval', 'approved'];
    const logs = await CommissionLog.findAll({
      where: { status: { [Op.in]: statuses }, [Op.and]: [sequelize.literal("JSON_UNQUOTE(JSON_EXTRACT(`calculated_meta`,'$.category')) = 'bonus'")] },
      raw: true,
    });
    const byUser = new Map();
    for (const log of logs) {
      let meta = log.calculated_meta; if (typeof meta === 'string') { try { meta = JSON.parse(meta); } catch { meta = {}; } }
      if (!meta || meta.category !== 'bonus') continue;
      if (accrualMonth && meta.accrual_month !== accrualMonth) continue;
      const cur = byUser.get(log.to_user_id) || { user_id: log.to_user_id, count: 0, total: 0, paid: 0, pending: 0, month: meta.accrual_month };
      cur.count += 1; cur.total += Number(log.amount) || 0;
      if (log.status === 'paid') cur.paid += Number(log.amount) || 0; else cur.pending += Number(log.amount) || 0;
      byUser.set(log.to_user_id, cur);
    }
    const ids = [...byUser.keys()];
    const users = ids.length ? await User.findAll({ where: { id: ids }, attributes: ['id', 'full_name', 'phone'], raw: true }) : [];
    const nameMap = new Map(users.map((u) => [u.id, u]));
    const rows = [];
    for (const [uid, r] of byUser) { const u = nameMap.get(uid); rows.push({ ...r, full_name: u?.full_name || null, phone: u?.phone || null }); }
    rows.sort((a, b) => b.pending - a.pending);
    return { month: accrualMonth || null, recipients: rows.length, total_pending: rows.reduce((s, r) => s + r.pending, 0), rows };
  },

  async payMonthlyRecruitBonuses(accrualMonth, { createdBy = null, note = null } = {}) {
    const t = await sequelize.transaction();
    try {
      const logs = await CommissionLog.findAll({
        where: { status: { [Op.in]: ['awaiting_approval', 'approved'] }, [Op.and]: [sequelize.literal("JSON_UNQUOTE(JSON_EXTRACT(`calculated_meta`,'$.category')) = 'bonus'")] },
        transaction: t, lock: t.LOCK.UPDATE,
      });
      const monthLogs = logs.filter((l) => { let m = l.calculated_meta; if (typeof m === 'string') { try { m = JSON.parse(m); } catch { m = {}; } } return m && m.accrual_month === accrualMonth; });
      if (monthLogs.length === 0) { await t.commit(); return { success: true, month: accrualMonth, recipients: 0, total: 0, note: 'Không có khoản thưởng nào của tháng này' }; }

      const masterWallet = await this.getMasterWallet(t);
      const batch = await CommissionPaymentBatch.create({ note: note || `Thưởng phát triển hệ thống tháng ${accrualMonth}`, created_by: createdBy, status: 'paid', paid_at: new Date() }, { transaction: t });

      const byUser = new Map();
      for (const log of monthLogs) { const a = byUser.get(log.to_user_id) || []; a.push(log); byUser.set(log.to_user_id, a); }

      let recipients = 0, total = 0, skipped = 0;
      for (const [userId, userLogs] of byUser) {
        const recipient = await User.findByPk(userId, { transaction: t });
        if (!recipient) { skipped++; continue; }
        const sum = userLogs.reduce((s, l) => s + Number(l.amount), 0);
        if (!(sum > 0)) continue;
        const label = `Thưởng phát triển hệ thống tháng ${accrualMonth}`;
        const res = await this._payCommission(t, masterWallet, recipient, sum, {
          note: label, noteEn: `Referral development bonus ${accrualMonth}`, orderId: null, commissionLogId: null, createdBy,
          masterReason: `Chi ${label} (đợt #${batch.id}) cho user ${recipient.id}`,
          masterNotes: `Đợt #${batch.id}, ${userLogs.length} khoản, tháng ${accrualMonth}`,
          notify: { type: 'COMMISSION_FN', level: 4, context: { commissionLabel: label, totalOrderAmount: sum } },
        });
        if (res.paid) {
          for (const l of userLogs) await l.update({ status: 'paid', paid_at: new Date(), payment_batch_id: batch.id }, { transaction: t });
          recipients++; total += sum;
        } else { skipped++; }
      }
      await batch.update({ total_amount: total, item_count: recipients }, { transaction: t });
      await t.commit();
      return { success: true, month: accrualMonth, batchId: batch.id, recipients, total, skipped };
    } catch (error) {
      if (t && !t.finished) { try { await t.rollback(); } catch (e) {} }
      console.error('❌ payMonthlyRecruitBonuses failed:', error);
      return { success: false, error: error.message };
    }
  },

  async voidUnpaidCommissionsForOrder(orderId, reason = 'Đơn bị hủy/đảo', transaction = null) {
    const [n] = await CommissionLog.update(
      { status: 'void', void_reason: reason },
      { where: { order_id: orderId, status: { [Op.in]: ['provisional', 'awaiting_approval', 'approved'] } }, transaction },
    );
    return n;
  },

  async _getCommissionPolicy(transaction = null) {
    try {
      const s = await Setting.findOne({ where: { key: 'commission_policy' }, transaction });
      const v = String(s?.value || '').toLowerCase().trim();
      return v === 'role_v2' ? 'role_v2' : 'rank_legacy';
    } catch {
      return 'rank_legacy';
    }
  },

  async _getRoleCommissionConfig(t = null) {
    const defaults = {
      role_pct: { tong_dai_ly: 14, dai_ly: 13, ctv: 8 },
      pool_pct: 14,
      ctv_parent_pct: 3,
      dai_ly_direct_pct: 5,
      dai_ly_indirect_pct: 2,
      recruit_bonus_pct: 0.5,
      processed_multiplier: 2,
    };
    try {
      const s = await Setting.findOne({ where: { key: 'commission_config' }, transaction: t });
      if (s && s.value) {
        const parsed = typeof s.value === 'string' ? JSON.parse(s.value) : s.value;
        return { ...defaults, ...parsed, role_pct: { ...defaults.role_pct, ...(parsed.role_pct || {}) } };
      }
    } catch (e) {
      console.error('commission_config lỗi parse, dùng mặc định:', e.message);
    }
    return defaults;
  },

  async _distributeRoleV2({ t, buyerId, options }) {
    const cfg = await this._getRoleCommissionConfig(t);
    const ROLE_PCT = cfg.role_pct;
    const POOL = Number(cfg.pool_pct) || 14;
    const PROC_MULT = Number(cfg.processed_multiplier) || 1;
    const orderId = options.orderId || null;
    const buyer = await User.findByPk(buyerId, { transaction: t });

    let items = [];
    if (orderId) {
      items = await OrderItem.findAll({ where: { order_id: orderId }, transaction: t, raw: true });
    } else if (Array.isArray(options.orderItems)) {
      items = options.orderItems;
    }
    const treeItems = items.filter((i) => i.product_id && !i.processed_ginseng_product_id);
    const processedItems = items.filter((i) => i.processed_ginseng_product_id);
    const baseTree = treeItems.reduce((s, i) => s + (Number(i.total_price) || 0), 0);
    const baseProcessed = processedItems.reduce((s, i) => s + (Number(i.total_price) || 0), 0);
    const totalBase = baseTree + baseProcessed;
    if (totalBase <= 0) {
      await t.commit();
      return { success: true, detail: [], note: 'Không có cây/sản phẩm chế biến trong đơn — bỏ qua hoa hồng' };
    }

    const refs = await Referral.findAll({ where: { referred_id: buyerId }, order: [['level', 'ASC']], transaction: t, raw: true });
    const chain = [];
    for (const r of refs) {
      const u = await User.findByPk(r.referrer_id, { transaction: t });
      if (u) chain.push({ user: u, level: Number(r.level), role: u.agent_role });
    }
    const minLevel = chain.length ? Math.min(...chain.map((c) => c.level)) : 0;
    const seller = chain.find((c) => c.level === minLevel);
    const above = seller ? chain.filter((c) => c.level > seller.level) : [];
    if (!seller || !ROLE_PCT[seller.role]) {
      await t.commit();
      return { success: true, detail: [], note: 'Không xác định được người bán hợp lệ (agent_role)' };
    }

    const poolStruct = [];
    const addPool = (u, pct, label, level, notifyType = 'COMMISSION_FN') => {
      if (u && pct > 0) poolStruct.push({ user: u, pct, label, level, notifyType });
    };
    let remaining = POOL - ROLE_PCT[seller.role];
    addPool(seller.user, ROLE_PCT[seller.role], 'Hoa hồng người bán', 0, 'COMMISSION_DIRECT');
    if (seller.role === 'ctv') {
      const parent = above.find((c) => c.level === seller.level + 1);
      if (parent && parent.role === 'ctv') { addPool(parent.user, cfg.ctv_parent_pct, 'Hoa hồng CTV cấp trên trực tiếp', 1); remaining -= cfg.ctv_parent_pct; }
      const dl = above.find((c) => c.role === 'dai_ly');
      if (dl) { const pct = dl.level === seller.level + 1 ? cfg.dai_ly_direct_pct : cfg.dai_ly_indirect_pct; addPool(dl.user, pct, 'Hoa hồng Đại lý', 2); remaining -= pct; }
      const tdl = above.find((c) => c.role === 'tong_dai_ly');
      if (tdl && remaining > 0) { addPool(tdl.user, remaining, 'Hoa hồng Tổng đại lý', 3); remaining = 0; }
    } else if (seller.role === 'dai_ly') {
      const tdl = above.find((c) => c.role === 'tong_dai_ly');
      if (tdl && remaining > 0) { addPool(tdl.user, remaining, 'Hoa hồng Tổng đại lý', 3); remaining = 0; }
    }

    const bonusStruct = [];
    const poolRecipientIds = new Set(poolStruct.map((p) => Number(p.user?.id)).filter(Boolean));
    const bonusRecipientIds = new Set();
    const bonusUnits = [seller, ...above].filter((c) => c.role === 'dai_ly' || c.role === 'tong_dai_ly');
    for (const unit of bonusUnits) {
      const recruiterId = unit.user.referred_by || unit.user.parent_id;
      if (!recruiterId) continue;
      if (poolRecipientIds.has(Number(recruiterId)) || bonusRecipientIds.has(Number(recruiterId))) continue;
      const recruiter = await User.findByPk(recruiterId, { transaction: t });
      if (recruiter) {
        bonusRecipientIds.add(Number(recruiter.id));
        bonusStruct.push({ user: recruiter, pct: Number(cfg.recruit_bonus_pct) || 0, label: `Thưởng phát triển hệ thống (tuyển ${unit.role === 'dai_ly' ? 'Đại lý' : 'Tổng đại lý'})`, level: 4, monthly: unit.role !== 'tong_dai_ly' });
      }
    }

    const recipients = [];
    const emit = (u, pct, baseAmt, label, level, notifyType, category, monthly = false) => {
      const value = Math.round((baseAmt * pct) / 100);
      if (u && pct > 0 && value > 0) {
        recipients.push({
          recipient: u, level, percent: pct, value,
          note: label, noteEn: label, notifyType, label, category, baseAmt, monthly,
          masterReason: `${label} (đơn ${orderId || 'N/A'})`,
        });
      }
    };
    for (const p of poolStruct) {
      if (baseTree > 0) emit(p.user, p.pct, baseTree, p.label, p.level, p.notifyType, 'tree');
      if (baseProcessed > 0) emit(p.user, p.pct * PROC_MULT, baseProcessed, `${p.label} (chế biến)`, p.level, p.notifyType, 'processed');
    }
    for (const b of bonusStruct) {
      emit(b.user, b.pct, totalBase, b.label, b.level, 'COMMISSION_FN', 'bonus', b.monthly);
    }

    const workflow = await this.isWorkflowEnabled(t);
    const masterWallet = await this.getMasterWallet(t);
    const pool = Math.round((baseTree * POOL) / 100) + Math.round((baseProcessed * POOL * PROC_MULT) / 100);
    const fromName = getUserDisplayName(buyer || seller.user);
    const detail = [];
    const nowMonth = (() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; })();
    for (const r of recipients) {
      if (!(r.value > 0)) continue;
      const isMonthlyBonus = r.category === 'bonus' && r.monthly;
      const deferred = workflow || isMonthlyBonus;
      const commissionLog = await CommissionLog.create({
        order_id: orderId, from_user_id: buyerId, to_user_id: r.recipient.id, level: r.level, amount: r.value,
        status: deferred ? 'awaiting_approval' : 'paid', paid_at: deferred ? null : new Date(),
        calculated_meta: { type: r.label, percent: r.percent, total_commission: pool, order_amount: r.baseAmt, category: r.category, policy: 'role_v2', ...(isMonthlyBonus ? { monthly_bonus: true, accrual_month: nowMonth } : {}) },
      }, { transaction: t });
      if (deferred) {
        detail.push({ user_id: r.recipient.id, percent: r.percent, amount: r.value, level: r.level, type: r.label, category: r.category, status: 'awaiting_approval', ...(isMonthlyBonus ? { monthly_bonus: true } : {}) });
        continue;
      }
      const res = await this._payCommission(t, masterWallet, r.recipient, r.value, {
        note: r.note, noteEn: r.noteEn, orderId, commissionLogId: commissionLog.id, masterReason: r.masterReason,
        masterNotes: `${r.label}: ${r.value}, tỉ lệ ${r.percent}%, đơn ${orderId || 'N/A'}`,
        notify: { type: r.notifyType, level: r.level, context: { orderId, fromUserId: buyerId, fromUserName: fromName, totalOrderAmount: totalBase, commissionLabel: r.label } },
      });
      if (!res.paid) { await commissionLog.update({ status: 'void', void_reason: 'Ví tổng không đủ số dư' }, { transaction: t }); continue; }
      detail.push({ user_id: r.recipient.id, percent: r.percent, amount: r.value, level: r.level, type: r.label, category: r.category, status: 'paid' });
    }
    await t.commit();
    return { success: true, detail, base: totalBase, pool };
  },

  async distributeCommission(userId, amount, options = {}) {
    const t = await sequelize.transaction();
    try {
      if (options.orderId) {
        const existing = await CommissionLog.findOne({ where: { order_id: options.orderId }, transaction: t, lock: t.LOCK.UPDATE });
        if (existing) {
          console.log(`⏭️ Commission distribution skipped: order #${options.orderId} already has CommissionLog #${existing.id}`);
          await t.commit();
          return { success: true, detail: [], skipped: true };
        }
      }

      const commissionPolicy = await this._getCommissionPolicy(t);
      if (commissionPolicy === 'role_v2') {
        return await this._distributeRoleV2({ t, buyerId: userId, options });
      }

    let totalCommission = 0;
    let commissionProductSummary = options.productName || null;
    let commissionProductSummaryEn = options.productNameEn || options.productName || null;
    
    console.log(`\n🎯 [distributeCommission START] userId=${userId}, amount=${amount}, orderId=${options.orderId}`);
    
    if (options.orderItems && Array.isArray(options.orderItems) && options.orderItems.length > 0) {
      let totalProductAmount = 0;
      const itemDetails = [];
      
      for (const item of options.orderItems) {
        let commissionPercent = 0;
        let productAmount = 0;
        let productName = item.product_name || item.productName || item.name || null;
        let productNameEn = productName;
        const quantity = Number(item.quantity) || 1;
        const unitPrice = Number(item.unit_price) || 0;

        if (item.product_id) {
          const product = await Product.findByPk(item.product_id);
          productName = product?.name || product?.code || productName;
          productNameEn = (product?.name_en && String(product.name_en).trim()) ? String(product.name_en).trim() : productName;
          if (product && product.commission_percent) {
            commissionPercent = parseFloat(product.commission_percent);
          }
          productAmount = unitPrice * quantity;
        } else if (item.processed_ginseng_product_id) {
          const product = await ProcessedGinsengProduct.findByPk(item.processed_ginseng_product_id);
          productName = product?.name || productName;
          productNameEn = (product?.name_en && String(product.name_en).trim()) ? String(product.name_en).trim() : productName;
          if (product && product.commission_percent) {
            commissionPercent = parseFloat(product.commission_percent);
          }
          productAmount = unitPrice * quantity;
        }

        totalProductAmount += productAmount;
        itemDetails.push({
          productAmount,
          commissionPercent,
          productName,
          productNameEn,
          quantity
        });
      }

      if (!commissionProductSummary) {
        commissionProductSummary = itemDetails
          .map((item) => item.productName ? `${item.productName} x${item.quantity}` : null)
          .filter(Boolean)
          .join('; ');
      }
      commissionProductSummaryEn = itemDetails
        .map((item) => item.productNameEn ? `${item.productNameEn} x${item.quantity}` : null)
        .filter(Boolean)
        .join('; ') || commissionProductSummary;
      
      console.log(`📦 [itemDetails] totalProductAmount=${totalProductAmount}, items=${JSON.stringify(itemDetails)}`);
      
      let avgCommissionPercent = 0;
      for (const detail of itemDetails) {
        if (totalProductAmount > 0) {
          avgCommissionPercent += (detail.productAmount / totalProductAmount) * detail.commissionPercent;
        } else {
          avgCommissionPercent += detail.commissionPercent;
        }
      }
      
      if (avgCommissionPercent === 0) {
        let fallbackPercent = 6;
        const setting = await Setting.findOne({ where: { key: 'commission_percent' } });
        if (setting && setting.value) {
          fallbackPercent = parseFloat(setting.value);
        }
        totalCommission = amount * (fallbackPercent / 100);
        console.log(`💰 [Commission calc - product fallback] fallbackPercent=${fallbackPercent}%, amount=${amount}, totalCommission=${totalCommission}`);
      } else {
        totalCommission = amount * (avgCommissionPercent / 100);
        console.log(`💰 [Commission calc] avgCommissionPercent=${avgCommissionPercent}%, amount=${amount}, totalCommission=${totalCommission}`);
      }
    } else {
      let commissionPercent = 6;
      const setting = await Setting.findOne({ where: { key: 'commission_percent' } });
      if (setting && setting.value) {
        commissionPercent = parseFloat(setting.value);
      }
      totalCommission = amount * (commissionPercent / 100);
      console.log(`💰 [Commission calc - fallback] commissionPercent=${commissionPercent}%, amount=${amount}, totalCommission=${totalCommission}`);
    }

    const masterWallet = await this.getMasterWallet(t);

    const user = await User.findByPk(userId);
    if (!user) {
      try { await t.rollback(); } catch (rbErr) { console.error('Commission rollback error:', rbErr.message); }
      console.error(`❌ [Commission] Không tìm thấy user #${userId} — bỏ chia hoa hồng đơn #${options.orderId || '?'}`);
      return { success: false, message: 'User not found' };
    }
    const userLevel = user.rank_id;
    const commissionContextBase = {
      orderId: options.orderId || null,
      orderNo: options.orderNo || null,
      fromUserId: user.id,
      fromUserName: getUserDisplayName(user),
      productName: commissionProductSummary,
      productNameEn: commissionProductSummaryEn,
      totalOrderAmount: formatCurrency(amount),
    };
    
    console.log(`👤 [User info] userId=${user.id}, rank_id=${userLevel}`);
    
    const commission = await CommissionLevel.findOne({ where: { level: userLevel } });
    if (!commission) return { success: false, message: 'Commission config not found' };

    console.log(`⚙️ [Commission config] direct_percent=${commission.direct_percent}, f1_percent=${commission.f1_percent}, f2_percent=${commission.f2_percent}`);

    const detail = [];
    const workflow = await this.isWorkflowEnabled(t);

    const tierLabels = ['Thưởng cho người giới thiệu trực tiếp', 'Thưởng cho người giới thiệu kế'];
    const tierLabelsEn = ['Direct referral bonus', 'Secondary referral bonus'];
    const recipients = [];

    if (commission.direct_percent > 0) {
      recipients.push({
        recipient: user,
        level: 0,
        percent: Number(commission.direct_percent),
        value: (totalCommission * Number(commission.direct_percent)) / 100,
        note: options.note || 'Khuyến mãi trực tiếp',
        noteEn: options.noteEn || 'Direct referral bonus',
        notifyType: 'COMMISSION_DIRECT',
        label: 'Khuyến mại trực tiếp',
        masterReason: `Thưởng khuyến mãi trực tiếp cho cho người mua ${user.id}`,
      });
    }

    const referrals = await Referral.findAll({
      where: { referred_id: userId },
      order: [['level', 'ASC']],
      transaction: t,
    });
    const fPercents = [commission.f1_percent, commission.f2_percent];
    for (let i = 0; i < 2; i++) {
      const ref = referrals[i];
      if (ref && fPercents[i] > 0) {
        const parent = await User.findByPk(ref.referrer_id, { transaction: t });
        if (parent) {
          recipients.push({
            recipient: parent,
            level: i + 1,
            percent: Number(fPercents[i]),
            value: (totalCommission * Number(fPercents[i])) / 100,
            note: options.note || tierLabels[i],
            noteEn: options.noteEn || tierLabelsEn[i],
            notifyType: 'COMMISSION_FN',
            label: tierLabels[i],
            masterReason: `${tierLabels[i]} cho user ${parent.id}`,
          });
        }
      }
    }

    for (const r of recipients) {
      if (!(r.value > 0)) continue;

      const commissionLog = await CommissionLog.create({
        order_id: options.orderId || null,
        from_user_id: user.id,
        to_user_id: r.recipient.id,
        level: r.level,
        amount: r.value,
        status: workflow ? 'awaiting_approval' : 'paid',
        paid_at: workflow ? null : new Date(),
        calculated_meta: {
          type: r.level === 0 ? 'direct' : r.label,
          percent: r.percent,
          total_commission: totalCommission,
          order_amount: amount,
        },
      }, { transaction: t });

      if (workflow) {
        detail.push({ user_id: r.recipient.id, percent: r.percent, amount: r.value, level: r.level, type: r.label, status: 'awaiting_approval' });
        continue;
      }

      const res = await this._payCommission(t, masterWallet, r.recipient, r.value, {
        note: r.note,
        noteEn: r.noteEn,
        orderId: options.orderId || null,
        commissionLogId: commissionLog.id,
        masterReason: r.masterReason,
        masterNotes: `${r.label}: ${r.value}, tỉ lệ: ${r.percent}%, từ đơn hàng: ${options.orderId || 'N/A'}`,
        notify: { type: r.notifyType, level: r.level, context: { ...commissionContextBase, commissionLabel: r.label } },
      });
      if (!res.paid) {
        await commissionLog.update({ status: 'void', void_reason: 'Ví tổng không đủ số dư' }, { transaction: t });
        continue;
      }
      detail.push({ user_id: r.recipient.id, percent: r.percent, amount: r.value, level: r.level, type: r.label, status: 'paid' });
    }

    await t.commit();
    return { success: true, detail };
  } catch (error) {
    if (t && !t.finished) {
      try { await t.rollback(); } catch (rbErr) { console.error('Commission rollback error:', rbErr.message); }
    }
    console.error('❌ Commission distribution failed, rolled back:', error);
    return { success: false, detail: [], error: error.message };
  }
  }
};
