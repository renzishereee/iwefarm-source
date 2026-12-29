import { Setting } from '../models/index.js';

const readInt = async (key, fallback, min, max, transaction = null) => {
  try {
    const row = await Setting.findOne({ where: { key }, transaction });
    const n = Number(String(row?.value ?? '').trim());
    if (!Number.isFinite(n)) return fallback;
    return Math.min(Math.max(Math.round(n), min), max);
  } catch {
    return fallback;
  }
};

export const getPaymentWindowMinutes = (transaction = null) =>
  readInt('trading_payment_minutes', 60, 5, 1440, transaction);

export const getConfirmWindowMinutes = (transaction = null) =>
  readInt('trading_confirm_minutes', 1440, 15, 10080, transaction);

export default { getPaymentWindowMinutes, getConfirmWindowMinutes };
