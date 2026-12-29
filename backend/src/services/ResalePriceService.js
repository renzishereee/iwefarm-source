import { nowVn } from '../helpers/vnTime.js';
import { Op } from 'sequelize';
import { ProductService, ProductServiceHistory } from '../models/index.js';
import { getDynamicPrice } from './ProductFeeCalculator.js';

const DAY_MS = 86400000;

export const computeRemainingServiceFee = async (productId, { transaction = null } = {}) => {
  const svcs = await ProductService.findAll({
    where: { product_id: productId, status: { [Op.in]: ['active', 'extended'] } },
    attributes: ['service_type', 'start_date', 'end_date', 'amount_paid'],
    transaction,
  });
  const nowMs = nowVn().getTime();
  const detail = { care: 0, insurance: 0 };
  for (const s of svcs) {
    const endMs = new Date(s.end_date).getTime();
    const startMs = new Date(s.start_date).getTime();
    const daysRemaining = Math.max(0, Math.ceil((endMs - nowMs) / DAY_MS));
    const periodDays = Math.max(1, Math.round((endMs - startMs) / DAY_MS));
    const fee = (Number(s.amount_paid) || 0) * (daysRemaining / periodDays);
    if (s.service_type === 'insurance') detail.insurance += fee;
    else detail.care += fee;
  }
  detail.care = Math.round(detail.care);
  detail.insurance = Math.round(detail.insurance);
  return { total: detail.care + detail.insurance, ...detail };
};

export const getServiceDetails = async (productId, { transaction = null } = {}) => {
  const svcs = await ProductService.findAll({
    where: { product_id: productId, status: { [Op.in]: ['active', 'extended'] } },
    attributes: ['id', 'service_type', 'start_date', 'end_date', 'amount_paid', 'years_paid', 'status'],
    transaction,
  });
  const nowMs = nowVn().getTime();
  const details = [];
  for (const s of svcs) {
    let lastPaidAt = s.start_date;
    if (s.status === 'extended') {
      const lastExtend = await ProductServiceHistory.findOne({
        where: { service_id: s.id, action: 'extend' },
        order: [['created_at', 'DESC']],
        attributes: ['created_at'],
        transaction,
      });
      if (lastExtend?.created_at) lastPaidAt = lastExtend.created_at;
    }
    const endMs = new Date(s.end_date).getTime();
    const startMs = new Date(s.start_date).getTime();
    const daysRemaining = Math.max(0, Math.ceil((endMs - nowMs) / DAY_MS));
    const periodDays = Math.max(1, Math.round((endMs - startMs) / DAY_MS));
    details.push({
      service_type: s.service_type,
      last_paid_at: lastPaidAt,
      start_date: s.start_date,
      end_date: s.end_date,
      days_remaining: daysRemaining,
      years_paid: s.years_paid,
      amount_paid: Number(s.amount_paid) || 0,
      fee_remaining: Math.round((Number(s.amount_paid) || 0) * (daysRemaining / periodDays)),
    });
  }
  return details;
};

export const computeResalePrice = async (product, { transaction = null } = {}) => {
  const dp = product?.birth_date ? await getDynamicPrice(product.birth_date) : null;
  const agePrice = Number(dp?.basePrice) || 0;
  const fee = await computeRemainingServiceFee(product.id, { transaction });
  const services = await getServiceDetails(product.id, { transaction });
  return {
    services,
    age_price: agePrice,
    care_fee_remaining: fee.care,
    insurance_fee_remaining: fee.insurance,
    service_fee_remaining: fee.total,
    suggested_price: agePrice + fee.total,
  };
};
