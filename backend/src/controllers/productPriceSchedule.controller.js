import { ProductPriceSchedule } from '../models/ProductPriceSchedule.js';
import { ProductPriceScheduleDaily } from '../models/ProductPriceScheduleDaily.js';
import { ProductFeeSchedule } from '../models/ProductFeeSchedule.js';
import { getDynamicPrice, getDynamicPriceByDayAge } from '../services/ProductFeeCalculator.js';

export const getAllPriceSchedule = async (req, res) => {
  try {
    const [prices, fees] = await Promise.all([
      ProductPriceSchedule.findAll({ order: [['month_age', 'ASC']] }),
      ProductFeeSchedule.findAll({ order: [['month_age', 'ASC'], ['fee_type', 'ASC']] }),
    ]);

    const feeMap = {};
    for (const f of fees) {
      if (!feeMap[f.month_age]) feeMap[f.month_age] = {};
      feeMap[f.month_age][f.fee_type] = f;
    }

    const schedule = prices.map((p) => {
      const basePrice = Number(p.base_price);
      const careFee = Number(feeMap[p.month_age]?.care?.amount ?? 0);
      const guaranteePercent = Number(feeMap[p.month_age]?.guarantee?.percent ?? 10);
      const guaranteeFee = Math.round(basePrice * (guaranteePercent / 100));
      const yearNum = Math.ceil(p.month_age / 12);
      return {
        month_age: p.month_age,
        year: yearNum,
        month_in_year: ((p.month_age - 1) % 12) + 1,
        base_price: basePrice,
        tax_plant_5pct: Math.round(basePrice * 0.05),
        care_fee: careFee,
        tax_care_10pct: Math.round(careFee * 0.10),
        guarantee_fee: guaranteeFee,
        tax_guarantee_10pct: Math.round(guaranteeFee * 0.10),
        total: basePrice + Math.round(basePrice * 0.05) + careFee + Math.round(careFee * 0.10) + guaranteeFee + Math.round(guaranteeFee * 0.10),
        updated_at: p.updated_at,
      };
    });

    res.json({ success: true, data: schedule });
  } catch (error) {
    console.error('getAllPriceSchedule error:', error);
    res.status(500).json({ success: false, message: 'Lỗi server' });
  }
};

export const getPriceByMonth = async (req, res) => {
  try {
    const monthAge = parseInt(req.params.month_age, 10);
    if (!monthAge || monthAge < 1 || monthAge > 60) {
      return res.status(400).json({ success: false, message: 'month_age phải từ 1 đến 60' });
    }
    const dynamic = await getDynamicPrice(null);
    const priceRow = await ProductPriceSchedule.findByPk(monthAge);
    const feeRows = await ProductFeeSchedule.findAll({ where: { month_age: monthAge } });
    if (!priceRow) return res.status(404).json({ success: false, message: 'Không tìm thấy' });

    const basePrice = Number(priceRow.base_price);
    const careFeeRow = feeRows.find((f) => f.fee_type === 'care');
    const guaranteeFeeRow = feeRows.find((f) => f.fee_type === 'guarantee');
    const careFee = Number(careFeeRow?.amount ?? 0);
    const guaranteePercent = Number(guaranteeFeeRow?.percent ?? 10);
    const guaranteeFee = Math.round(basePrice * (guaranteePercent / 100));

    res.json({
      success: true,
      data: {
        month_age: monthAge,
        base_price: basePrice,
        care_fee: careFee,
        guarantee_fee: guaranteeFee,
        guarantee_percent: guaranteePercent,
        tax_plant_5pct: Math.round(basePrice * 0.05),
        tax_care_10pct: Math.round(careFee * 0.10),
        tax_guarantee_10pct: Math.round(guaranteeFee * 0.10),
        total: basePrice + Math.round(basePrice * 0.05) + careFee + Math.round(careFee * 0.10) + guaranteeFee + Math.round(guaranteeFee * 0.10),
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Lỗi server' });
  }
};

export const getCurrentPriceByBirthDate = async (req, res) => {
  try {
    const { birth_date } = req.query;
    if (!birth_date) {
      return res.status(400).json({ success: false, message: 'Thiếu birth_date (YYYY-MM-DD)' });
    }

    const dynamic = await getDynamicPrice(birth_date);
    if (!dynamic) {
      return res.status(400).json({ success: false, message: 'birth_date không hợp lệ hoặc chưa có giá' });
    }

    const { dayAge, monthAge, basePrice, careFee, guaranteeFee } = dynamic;

    res.json({
      success: true,
      data: {
        birth_date,
        day_age: dayAge,
        month_age: monthAge,
        year: Math.ceil(dayAge / 365),
        base_price: basePrice,
        care_fee: careFee,
        guarantee_fee: guaranteeFee,
        tax_plant_5pct: Math.round(basePrice * 0.05),
        tax_care_10pct: Math.round(careFee * 0.10),
        tax_guarantee_10pct: Math.round(guaranteeFee * 0.10),
        total: basePrice + Math.round(basePrice * 0.05) + careFee + Math.round(careFee * 0.10) + guaranteeFee + Math.round(guaranteeFee * 0.10),
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Lỗi server' });
  }
};

export const getPriceByDay = async (req, res) => {
  try {
    const dayAge = parseInt(req.params.day_age, 10);
    if (!dayAge || dayAge < 1 || dayAge > 1825) {
      return res.status(400).json({ success: false, message: 'day_age phải từ 1 đến 1825' });
    }

    const dynamic = await getDynamicPriceByDayAge(dayAge);
    if (!dynamic) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy' });
    }

    const { basePrice, careFee, guaranteeFee, monthAge } = dynamic;

    res.json({
      success: true,
      data: {
        day_age: dayAge,
        month_age: monthAge,
        base_price: basePrice,
        care_fee: careFee,
        guarantee_fee: guaranteeFee,
        tax_plant_5pct: Math.round(basePrice * 0.05),
        tax_care_10pct: Math.round(careFee * 0.10),
        tax_guarantee_10pct: Math.round(guaranteeFee * 0.10),
        total: basePrice + Math.round(basePrice * 0.05) + careFee + Math.round(careFee * 0.10) + guaranteeFee + Math.round(guaranteeFee * 0.10),
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Lỗi server' });
  }
};

export const updatePriceForMonth = async (req, res) => {
  try {
    const monthAge = parseInt(req.params.month_age, 10);
    if (!monthAge || monthAge < 1 || monthAge > 60) {
      return res.status(400).json({ success: false, message: 'month_age phải từ 1 đến 60' });
    }

    const { base_price, care_fee, guarantee_percent } = req.body;

    if (base_price !== undefined) {
      await ProductPriceSchedule.upsert({ month_age: monthAge, base_price: Number(base_price), updated_at: new Date() });
    }
    if (care_fee !== undefined) {
      await ProductFeeSchedule.upsert({ month_age: monthAge, fee_type: 'care', amount: Number(care_fee), percent: 0 });
    }
    if (guarantee_percent !== undefined) {
      await ProductFeeSchedule.upsert({ month_age: monthAge, fee_type: 'guarantee', amount: 0, percent: Number(guarantee_percent) });
    }

    res.json({ success: true, message: `Đã cập nhật giá tháng ${monthAge}` });
  } catch (error) {
    console.error('updatePriceForMonth error:', error);
    res.status(500).json({ success: false, message: 'Lỗi server' });
  }
};
