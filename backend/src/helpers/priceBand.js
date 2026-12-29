import { Setting } from '../models/index.js';
import { getDynamicPrice, getDynamicPriceByMonthAge } from '../services/ProductFeeCalculator.js';
import { computeRemainingServiceFee } from '../services/ResalePriceService.js';

export const PRICE_BAND = 0.10;

export const isPriceBandEnabled = async (transaction = null) => {
  try {
    const s = await Setting.findOne({ where: { key: 'trading_price_band_enabled' }, transaction });
    return String(s?.value || '').toLowerCase().trim() === 'true';
  } catch {
    return false;
  }
};

export const validatePriceBand = async ({ price, birthDate = null, monthAge = null, productId = null }) => {
  let info = null;
  if (birthDate) info = await getDynamicPrice(birthDate);
  else if (monthAge) info = await getDynamicPriceByMonthAge(monthAge);

  const listed = Number(info?.basePrice) || 0;
  if (!(listed > 0)) return { ok: true, skipped: true };

  let feeRemaining = 0;
  if (productId) {
    try {
      const fee = await computeRemainingServiceFee(productId);
      feeRemaining = Number(fee?.total) || 0;
    } catch {
      feeRemaining = 0;
    }
  }

  const ref = listed + feeRemaining;
  const min = Math.round(ref * (1 - PRICE_BAND));
  const max = Math.round(ref * (1 + PRICE_BAND));
  const p = Number(price) || 0;
  const ok = p >= min && p <= max;
  const fmt = (n) => n.toLocaleString('vi-VN');
  return {
    ok, listed, ref, feeRemaining, min, max,
    message: ok
      ? null
      : `Giá phải trong khoảng ±10% giá bán lại chuẩn: ${fmt(min)}đ – ${fmt(max)}đ (chuẩn ${fmt(ref)}đ = giá cây theo tuổi ${fmt(listed)}đ + phí CS&BV còn lại ${fmt(feeRemaining)}đ)`,
  };
};
