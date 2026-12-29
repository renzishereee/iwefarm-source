import { Op } from 'sequelize';
import { SellOrder, Product } from '../models/index.js';
import { getDynamicPriceByMonthAge } from './ProductFeeCalculator.js';

export const ageClassListedPrice = async (age) => {
  const a = Number(age);
  if (!a || a < 1) return null;
  const dp = await getDynamicPriceByMonthAge(a * 12);
  if (!dp) return null;
  const basePrice = Math.round(Number(dp.basePrice) || 0);
  const careFee = Math.round(Number(dp.careFee) || 0);
  const guaranteeFee = Math.round(Number(dp.guaranteeFee) || 0);
  if (!(basePrice > 0)) return null;
  const listed = basePrice + careFee + guaranteeFee;
  return {
    age: a,
    base_price: basePrice,
    care_fee: careFee,
    guarantee_fee: guaranteeFee,
    listed_price: listed,
  };
};

export const priceForPct = (listedPrice, pct) =>
  Math.round(Number(listedPrice || 0) * (1 + Number(pct || 0) / 100));

export const lowestAskForAge = async (age) => {
  const a = Number(age);
  if (!a || a < 1) return null;
  const row = await SellOrder.findOne({
    where: { status: 'active', remaining_quantity: { [Op.gt]: 0 } },
    include: [{ model: Product, required: true, attributes: [], where: { age: a, is_disputed: false, name: { [Op.notLike]: '%demo%' } } }],
    order: [['price', 'ASC']],
    attributes: ['price'],
  });
  return row ? Math.round(Number(row.price)) : null;
};

export default { ageClassListedPrice, priceForPct, lowestAskForAge };
