import { Setting } from '../models/index.js';

export const TRADING_DURATION_DAYS = [1, 3, 7, 15, 30];

export const normalizeTradingDurationDays = (value, fallback = 7) => {
  const parsed = Number(value);
  return TRADING_DURATION_DAYS.includes(parsed) ? parsed : fallback;
};

export const getTradingHoldMinutes = async (requestedDays = null) => {
  if (requestedDays !== null && requestedDays !== undefined && requestedDays !== '') {
    return normalizeTradingDurationDays(requestedDays) * 1440;
  }

  let mode = 'end_of_day';
  let minutes = 7 * 1440;
  try {
    const s = await Setting.findOne({ where: { key: 'trading_hold' } });
    if (s && s.value) {
      const c = typeof s.value === 'string' ? JSON.parse(s.value) : s.value;
      if (c && (c.mode === 'minutes' || c.mode === 'end_of_day')) mode = c.mode;
      if (Number(c && c.minutes) > 0) minutes = Number(c.minutes);
    }
  } catch (e) {
    console.error('trading_hold config lỗi parse, dùng end_of_day:', e.message);
  }
  if (mode === 'minutes') return Math.max(1, Math.round(minutes));
  const now = new Date();
  const vnNow = new Date(now.getTime() + 7 * 3600 * 1000);
  const vnEod = new Date(Date.UTC(vnNow.getUTCFullYear(), vnNow.getUTCMonth(), vnNow.getUTCDate(), 23, 59, 59, 999));
  const mins = Math.ceil((vnEod.getTime() - vnNow.getTime()) / 60000);
  return Math.max(1, mins);
};
