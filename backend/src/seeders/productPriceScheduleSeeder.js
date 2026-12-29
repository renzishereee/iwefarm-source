import { sequelize } from '../config/database.js';
import { ProductPriceSchedule } from '../models/ProductPriceSchedule.js';
import { ProductFeeSchedule } from '../models/ProductFeeSchedule.js';

const BASE_PRICES = [
  25400, 38100, 46990, 55880, 64770, 73660, 82550, 91440, 100330, 109220, 118110, 127000,
  148590, 173990, 199390, 224790, 250190, 275590, 300990, 326390, 351790, 377190, 402590, 427990,
  478790, 529590, 580390, 631190, 681990, 732790, 783590, 834390, 885190, 935990, 986790, 1037590,
  1151890, 1266190, 1380490, 1494790, 1609090, 1723390, 1837690, 1951990, 2066290, 2180590, 2294890, 2409190,
  2599690, 2790190, 2980690, 3171190, 3361690, 3552190, 3742690, 3933190, 4123690, 4314190, 4504690, 4695190,
];

const CARE_FEE_BY_YEAR = [50800, 63500, 76200, 88900, 101600];

const GUARANTEE_FEE_PERCENT = 25.00;

export const seedProductPriceSchedule = async () => {
  const t = await sequelize.transaction();
  try {
    await sequelize.query(`
      CREATE TABLE IF NOT EXISTS product_price_schedule (
        month_age   TINYINT UNSIGNED NOT NULL COMMENT 'Tháng tuổi cây (1–60)',
        base_price  BIGINT UNSIGNED NOT NULL DEFAULT 0 COMMENT 'Giá gốc theo tháng (điểm)',
        updated_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        PRIMARY KEY (month_age)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='Bảng giá gốc cây sâm theo tháng tuổi';
    `, { transaction: t });

    await sequelize.query(`
      CREATE TABLE IF NOT EXISTS product_fee_schedule (
        id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
        month_age   TINYINT UNSIGNED NOT NULL COMMENT 'Tháng tuổi cây (1–60)',
        fee_type    ENUM('care','guarantee') NOT NULL COMMENT 'Loại phí',
        amount      BIGINT UNSIGNED NOT NULL DEFAULT 0 COMMENT 'Số tiền cố định',
        percent     DECIMAL(5,2) NOT NULL DEFAULT 0.00 COMMENT 'Phần trăm tính trên base_price',
        updated_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        UNIQUE KEY uq_month_fee_type (month_age, fee_type)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='Bảng phí chăm sóc và đảm bảo theo tháng';
    `, { transaction: t });

    const existingCount = await ProductPriceSchedule.count({ transaction: t });
    if (existingCount >= 60) {
      console.log('✅ product_price_schedule already seeded — skipping.');
      await t.commit();
      return;
    }

    await ProductPriceSchedule.destroy({ where: {}, truncate: true, transaction: t });
    await ProductFeeSchedule.destroy({ where: {}, truncate: true, transaction: t });

    const priceRows = BASE_PRICES.map((basePrice, i) => ({
      month_age: i + 1,
      base_price: basePrice,
      updated_at: new Date(),
    }));
    await ProductPriceSchedule.bulkCreate(priceRows, { transaction: t });

    const feeRows = [];
    for (let month = 1; month <= 60; month++) {
      const yearIndex = Math.min(Math.ceil(month / 12), 5) - 1;
      const careFee = CARE_FEE_BY_YEAR[yearIndex];

      feeRows.push(
        { month_age: month, fee_type: 'care',      amount: careFee, percent: 0.00 },
        { month_age: month, fee_type: 'guarantee', amount: 0,       percent: GUARANTEE_FEE_PERCENT },
      );
    }
    await ProductFeeSchedule.bulkCreate(feeRows, {
      updateOnDuplicate: ['amount', 'percent', 'updated_at'],
      transaction: t,
    });

    await t.commit();
    console.log('✅ product_price_schedule + product_fee_schedule seeded (60 months).');
  } catch (err) {
    await t.rollback();
    console.error('❌ seedProductPriceSchedule failed:', err.message);
    throw err;
  }
};
