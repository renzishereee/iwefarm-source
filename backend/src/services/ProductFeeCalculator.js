import { ProductFeeOptions } from '../models/ProductFeeOptions.js';
import { ProductPriceScheduleDaily } from '../models/ProductPriceScheduleDaily.js';
import { ProductFeeSchedule } from '../models/ProductFeeSchedule.js';
import { Setting } from '../models/Setting.js';

const DEFAULT_GUARANTEE_FEE_PERCENT = 25;
const DEFAULT_VAT_PLANT_PERCENT = 5;
const DEFAULT_VAT_SERVICE_PERCENT = 8;
const DEFAULT_VAT_CARE_PROTECTION_PERCENT = 10;
const SERVICE_VAT_TYPES = new Set(['processed_ginseng', 'processed_ginseng_product', 'service']);
const MONTH_AGE_MAX = 60;
const DAY_AGE_MAX = 1825;
const AVG_DAYS_PER_MONTH = 365 / 12;

const toNumber = (value, fallback = 0) => {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
};

export const getPlantMonthAge = (birthDate) => {
  if (!birthDate) return null;
  const birth = new Date(birthDate);
  const now = new Date();
  const months =
    (now.getFullYear() - birth.getFullYear()) * 12 + (now.getMonth() + 1);
  return Math.min(Math.max(months, 1), MONTH_AGE_MAX);
};

export const getPlantDayAge = (birthDate) => {
  if (!birthDate) return null;
  const birth = new Date(birthDate);
  const now = new Date();
  const days = Math.floor((now - birth) / 86400000) + 1;
  return Math.min(Math.max(days, 1), DAY_AGE_MAX);
};

export const getDynamicPriceByDayAge = async (dayAge) => {
  if (!dayAge || dayAge < 1) return null;
  const clampedDay = Math.min(Math.max(Math.round(dayAge), 1), DAY_AGE_MAX);
  const monthAge = Math.min(Math.max(Math.ceil(clampedDay / AVG_DAYS_PER_MONTH), 1), MONTH_AGE_MAX);

  const [priceRow, feeRows] = await Promise.all([
    ProductPriceScheduleDaily.findByPk(clampedDay),
    ProductFeeSchedule.findAll({ where: { month_age: monthAge } }),
  ]);
  if (!priceRow) return null;

  const basePrice = toNumber(priceRow.base_price);
  const careFeeRow = feeRows.find((f) => f.fee_type === 'care');
  const guaranteeFeeRow = feeRows.find((f) => f.fee_type === 'guarantee');
  const careFee = toNumber(careFeeRow?.amount ?? 0);
  const guaranteePercent = toNumber(guaranteeFeeRow?.percent ?? DEFAULT_GUARANTEE_FEE_PERCENT);
  const guaranteeFee = Math.round(basePrice * (guaranteePercent / 100));

  return { dayAge: clampedDay, monthAge, basePrice, careFee, guaranteeFee };
};

export const getDynamicPriceByMonthAge = async (monthAge) => {
  if (!monthAge || monthAge < 1) return null;
  const clampedMonth = Math.min(Math.max(monthAge, 1), MONTH_AGE_MAX);
  const approxDay = Math.round(clampedMonth * AVG_DAYS_PER_MONTH);
  return getDynamicPriceByDayAge(approxDay);
};

export const getDynamicPrice = async (birthDate) => {
  const dayAge = getPlantDayAge(birthDate);
  if (!dayAge) return null;
  return getDynamicPriceByDayAge(dayAge);
};

export const getInsuranceFeePercent = () => {
  const configured = toNumber(process.env.INSURANCE_FEE_PERCENT, DEFAULT_GUARANTEE_FEE_PERCENT);
  return configured > 0 ? configured : DEFAULT_GUARANTEE_FEE_PERCENT;
};

export const getVatPlantPercent = async () => {
  const setting = await Setting.findOne({ where: { key: 'vat_plant_percent' } });
  const val = toNumber(setting?.value, 0);
  return val > 0 ? val : DEFAULT_VAT_PLANT_PERCENT;
};

export const getVatServicePercent = async () => {
  const setting = await Setting.findOne({ where: { key: 'vat_service_percent' } });
  const val = toNumber(setting?.value, 0);
  return val > 0 ? val : DEFAULT_VAT_SERVICE_PERCENT;
};

export const getVatCareProtectionPercent = async () => {
  const setting = await Setting.findOne({ where: { key: 'vat_care_protection_percent' } });
  const val = toNumber(setting?.value, 0);
  return val > 0 ? val : DEFAULT_VAT_CARE_PROTECTION_PERCENT;
};

export const getVatProcessedPercent = async () => {
  const setting = await Setting.findOne({ where: { key: 'vat_processed_percent' } });
  const val = toNumber(setting?.value, 0);
  return val > 0 ? val : DEFAULT_VAT_SERVICE_PERCENT;
};

export const getVatPercent = async (itemType = 'product') => {
  if (SERVICE_VAT_TYPES.has(itemType)) {
    return getVatServicePercent();
  }
  return getVatPlantPercent();
};

export const getFeeOptionInsurancePercent = (feeOption = null) => {
  const plain = feeOption && typeof feeOption.toJSON === 'function' ? feeOption.toJSON() : feeOption;
  const configured = toNumber(plain?.price_percent, 0);
  if (configured > 0) return configured;
  return getInsuranceFeePercent();
};

export const calculateInsuranceFee = (product, years = 1, feeOption = null) => {
  const basePrice = toNumber(product?.price);
  const selectedYears = Math.max(1, toNumber(years, 1));
  const percent = getFeeOptionInsurancePercent(feeOption);
  return Math.round(basePrice * (percent / 100) * selectedYears);
};

export const calculateFeeOptionPrice = (product, feeOption) => {
  if (!feeOption) return 0;
  const plain = typeof feeOption.toJSON === 'function' ? feeOption.toJSON() : feeOption;

  if (plain.fee_type === 'insurance') {
    return calculateInsuranceFee(product, plain.years, plain);
  }

  return toNumber(plain.price);
};

export const decorateFeeOptionForProduct = (product, feeOption) => {
  if (!feeOption) return null;
  const plain = typeof feeOption.toJSON === 'function' ? feeOption.toJSON() : { ...feeOption };
  const calculatedPrice = calculateFeeOptionPrice(product, plain);

  return {
    ...plain,
    configured_price: plain.price,
    configured_price_percent:
      plain.fee_type === 'insurance' ? getFeeOptionInsurancePercent(plain) : null,
    price: calculatedPrice,
    calculated_price: calculatedPrice,
    calculation_type: plain.fee_type === 'insurance' ? 'percent_of_current_product_price' : 'fixed',
    calculation_percent:
      plain.fee_type === 'insurance' ? getFeeOptionInsurancePercent(plain) : null,
    base_product_price: toNumber(product?.price),
  };
};

export const getFeeOptionsForProduct = async (product, options = {}) => {
  if (!product?.age) {
    return [];
  }

  const { feeType, activeOnly = true } = options;
  const whereClause = { age: product.age };
  if (feeType) whereClause.fee_type = feeType;
  if (activeOnly) whereClause.is_active = true;

  const feeOptions = await ProductFeeOptions.findAll({
    where: whereClause,
    order: [['fee_type', 'ASC'], ['years', 'ASC']],
  });

  return feeOptions.map((feeOption) => decorateFeeOptionForProduct(product, feeOption));
};

export const getGroupedFeeOptionsForProduct = async (product, options = {}) => {
  const feeOptions = await getFeeOptionsForProduct(product, options);
  return {
    care_fees: feeOptions.filter((opt) => opt.fee_type === 'care'),
    insurance_fees: feeOptions.filter((opt) => opt.fee_type === 'insurance'),
  };
};

export const getCalculatedFeeOption = async (product, feeOptionId, feeType, transaction = null) => {
  if (!feeOptionId) return null;
  const feeOption = await ProductFeeOptions.findByPk(feeOptionId, { transaction });
  if (!feeOption || (feeType && feeOption.fee_type !== feeType)) return null;
  if (feeOption.is_active !== true) return null;
  if (Number(feeOption.age) !== Number(product?.age)) return null;
  return decorateFeeOptionForProduct(product, feeOption);
};

export const calculateProductTotalPrice = async (
  product,
  quantity = 1,
  careFeeOptionId = null,
  insuranceFeeOptionId = null
) => {
  if (!product) return 0;

  const dynamic = await getDynamicPrice(product.birth_date);
  if (dynamic) {
    const { basePrice, careFee, guaranteeFee } = dynamic;
    const totalPerItem = basePrice + careFee + guaranteeFee;
    return totalPerItem * Math.max(1, toNumber(quantity, 1));
  }

  const basePrice = toNumber(product.price);
  const careOption = await getCalculatedFeeOption(product, careFeeOptionId, 'care');
  const insuranceOption = await getCalculatedFeeOption(product, insuranceFeeOptionId, 'insurance');
  const totalPerItem = basePrice + toNumber(careOption?.price) + toNumber(insuranceOption?.price);

  return totalPerItem * Math.max(1, toNumber(quantity, 1));
};

export const calculateOrderItemWithVAT = async (
  product,
  quantity = 1,
  careFeeOptionId = null,
  insuranceFeeOptionId = null,
  itemType = 'product'
) => {
  if (!product) return { lineTotal: 0, vatAmount: 0, totalWithVat: 0, basePrice: 0, careFee: 0, insuranceFee: 0, subtotal: 0 };

  const dynamic = await getDynamicPrice(product.birth_date);
  let basePrice, careFee, insuranceFee;

  if (dynamic) {
    basePrice = dynamic.basePrice;
    careFee = dynamic.careFee;
    insuranceFee = dynamic.guaranteeFee;
  } else {
    basePrice = toNumber(product.price);
    const careOption = await getCalculatedFeeOption(product, careFeeOptionId, 'care');
    const insuranceOption = await getCalculatedFeeOption(product, insuranceFeeOptionId, 'insurance');
    careFee = toNumber(careOption?.price);
    insuranceFee = toNumber(insuranceOption?.price);
  }

  const qty = Math.max(1, toNumber(quantity, 1));

  const subtotalPerItem = basePrice + careFee + insuranceFee;
  const subtotal = subtotalPerItem * qty;

  const vatPlantPercent = await getVatPlantPercent();
  const vatServicePercent = await getVatServicePercent();
  const vatCareProtectionPercent = await getVatCareProtectionPercent();
  const productType = itemType || product?.type || 'product';
  const baseVatPercent = SERVICE_VAT_TYPES.has(productType) ? vatServicePercent : vatPlantPercent;

  const plantVat = Math.round(basePrice * (baseVatPercent / 100));
  const careVat = Math.round(careFee * (vatCareProtectionPercent / 100));
  const insuranceVat = Math.round(insuranceFee * (vatCareProtectionPercent / 100));
  const vatPerItem = plantVat + careVat + insuranceVat;
  const vatAmount = vatPerItem * qty;

  const totalWithVat = subtotal + vatAmount;

  return {
    basePrice,
    careFee,
    insuranceFee,
    subtotal,
    vatAmount,
    plantVat: plantVat * qty,
    careVat: careVat * qty,
    insuranceVat: insuranceVat * qty,
    totalWithVat,
    lineTotal: subtotal,
    vatPlantPercent: baseVatPercent,
    vatServicePercent,
    vatCareProtectionPercent,
  };
};
