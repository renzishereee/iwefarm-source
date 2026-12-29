import { AuditLog } from '../models/index.js';

export const logAudit = (action, actorId, target = null, meta = null) => {
  try {
    AuditLog.create({ action, actor_id: actorId || null, target, meta })
      .catch((e) => console.error('[audit] create failed:', e.message));
  } catch (e) {
    console.error('[audit] logAudit error:', e.message);
  }
};

export const clientIp = (req) => {
  const xff = req?.headers?.['x-forwarded-for'];
  if (xff) return String(xff).split(',')[0].trim();
  return req?.socket?.remoteAddress || req?.ip || null;
};
