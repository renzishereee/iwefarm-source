import { Op } from 'sequelize';
import { Referral, AgentQuota, User, QuotaNotificationSent } from '../models/index.js';
import { sumPaidOrders, periodBounds, daysLeftInQuarter } from './NetworkSalesService.js';
import { sendAndPersistToUser } from '../helpers/notificationHelper.js';

const fullDownlineIds = async (userId) => {
  const rows = await Referral.findAll({ where: { referrer_id: userId }, attributes: ['referred_id'], raw: true });
  return rows.map((r) => r.referred_id);
};

const ROLES_WITH_QUOTA = ['ctv', 'dai_ly', 'tong_dai_ly'];

export const getQuotaProgress = async (user) => {
  const role = user.agent_role || 'customer';
  if (!ROLES_WITH_QUOTA.includes(role)) return { has_quota: false, agent_role: role };

  const quota = await AgentQuota.findOne({ where: { agent_role: role, period_type: 'quarter', is_active: true }, raw: true });
  if (!quota) return { has_quota: false, agent_role: role };

  const b = periodBounds();
  const teamIds = [user.id, ...(await fullDownlineIds(user.id))];
  const achieved = await sumPaidOrders(teamIds, { from: b.startOfQuarter, to: b.now });
  const target = Number(quota.target_amount) || 0;
  const percent = target > 0 ? Math.round((achieved / target) * 1000) / 10 : 0;
  const remaining = Math.max(0, target - achieved);
  const daysLeft = daysLeftInQuarter(b);

  let status = 'on_track';
  if (target > 0 && achieved >= target) status = 'reached';
  else if (percent >= quota.warn_threshold_percent) status = 'near';
  else if (daysLeft <= quota.risk_days_left) status = 'at_risk';

  return {
    has_quota: true,
    agent_role: role,
    period_type: 'quarter',
    period_key: b.quarterKey,
    target,
    achieved,
    percent,
    remaining,
    days_left: daysLeft,
    warn_threshold_percent: quota.warn_threshold_percent,
    status,
  };
};

const fmt = (v, lang) => new Intl.NumberFormat(lang === 'en' ? 'en-US' : 'vi-VN').format(Math.round(v) || 0) + '₫';

const buildQuotaMessage = (kind, p, lang) => {
  const en = lang === 'en';
  const pct = p.percent;
  const rem = fmt(p.remaining, lang);
  const pk = p.period_key;
  if (kind === 'reached') {
    return en
      ? { title: '🎉 Quarterly target reached!', body: `Congratulations! You've hit your ${pk} target. Contact admin to be considered for a level upgrade.` }
      : { title: '🎉 Đạt chỉ tiêu quý!', body: `Chúc mừng! Bạn đã đạt chỉ tiêu quý ${pk}. Liên hệ admin để được xét thăng cấp.` };
  }
  if (kind === 'at_risk') {
    return en
      ? { title: '⚠️ Quarterly target at risk', body: `Only ${p.days_left} days left in ${pk} and you're at ${pct}%. ${rem} still needed.` }
      : { title: '⚠️ Nguy cơ chưa đạt chỉ tiêu', body: `Còn ${p.days_left} ngày là hết quý ${pk} nhưng bạn mới đạt ${pct}%. Cần thêm ${rem}.` };
  }
  return en
    ? { title: '🎯 Almost at your quarterly target', body: `You've reached ${pct}% of your ${pk} target. ${rem} to go!` }
    : { title: '🎯 Sắp đạt chỉ tiêu quý', body: `Bạn đã đạt ${pct}% chỉ tiêu quý ${pk}. Còn thiếu ${rem} là hoàn thành!` };
};

export const checkQuotaProgressAndNotify = async ({ dryRun = false } = {}) => {
  const agents = await User.findAll({
    where: { agent_role: { [Op.in]: ROLES_WITH_QUOTA }, is_active: true },
    attributes: ['id', 'agent_role', 'language'],
    raw: true,
  });
  let sent = 0, skipped = 0, considered = 0;
  const detail = [];
  for (const u of agents) {
    const p = await getQuotaProgress(u);
    if (!p.has_quota || p.target <= 0) continue;
    considered++;
    const kind = ['reached', 'near', 'at_risk'].includes(p.status) ? p.status : null;
    if (!kind) continue;

    if (!dryRun) {
      try {
        await QuotaNotificationSent.create({ user_id: u.id, period_key: p.period_key, kind });
      } catch (e) {
        skipped++;
        continue;
      }
    }
    const msg = buildQuotaMessage(kind, p, u.language || 'vi');
    if (!dryRun) {
      try {
        await sendAndPersistToUser(u.id, { title: msg.title, body: msg.body, data: { type: `QUOTA_${kind.toUpperCase()}`, period_key: p.period_key, percent: p.percent } });
      } catch (e) {
        console.error(`[quota] send fail user ${u.id}:`, e.message);
      }
    }
    sent++;
    detail.push({ user_id: u.id, kind, percent: p.percent });
  }
  console.log(`[quota] checked ${agents.length} agents (${considered} with quota) -> sent ${sent}, skipped(dedupe) ${skipped}${dryRun ? ' [DRY-RUN]' : ''}`);
  return { agents: agents.length, considered, sent, skipped, detail };
};

export { ROLES_WITH_QUOTA, fullDownlineIds };
