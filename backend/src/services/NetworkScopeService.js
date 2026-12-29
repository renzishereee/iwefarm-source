import { Op } from 'sequelize';
import { Referral } from '../models/index.js';

const UNLIMITED_ROLES = new Set(['admin', 'staff']);

export const getScopeSpec = (me) => {
  if (UNLIMITED_ROLES.has(me?.role)) return { unlimited: true, maxLevel: null };
  const agentRole = me?.agent_role || 'customer';
  if (agentRole === 'tong_dai_ly' || agentRole === 'dai_ly') {
    return { unlimited: false, maxLevel: null };
  }
  return { unlimited: false, maxLevel: 1 };
};

export const getScopedDownlineIds = async (me) => {
  const spec = getScopeSpec(me);
  if (spec.unlimited) return null;
  const where = { referrer_id: me.id };
  if (spec.maxLevel) where.level = { [Op.lte]: spec.maxLevel };
  const rows = await Referral.findAll({ where, attributes: ['referred_id'], raw: true });
  return rows.map((r) => r.referred_id);
};

export const isMemberInScope = async (me, memberId) => {
  const id = Number(memberId);
  if (!Number.isInteger(id) || id <= 0) return false;
  if (id === me.id) return true;
  const spec = getScopeSpec(me);
  if (spec.unlimited) return true;
  const where = { referrer_id: me.id, referred_id: id };
  if (spec.maxLevel) where.level = { [Op.lte]: spec.maxLevel };
  const row = await Referral.findOne({ where, attributes: ['id'], raw: true });
  return !!row;
};
