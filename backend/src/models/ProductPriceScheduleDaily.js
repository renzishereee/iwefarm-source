import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const ProductPriceScheduleDaily = sequelize.define('ProductPriceScheduleDaily', {
  day_age: {
    type: DataTypes.SMALLINT.UNSIGNED,
    primaryKey: true,
    allowNull: false,
    comment: 'Ngày tuổi cây (1–1825)',
  },
  base_price: {
    type: DataTypes.BIGINT.UNSIGNED,
    allowNull: false,
    defaultValue: 0,
    comment: 'Giá gốc cây tại ngày này (VNĐ)',
  },
  updated_at: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
  },
}, {
  tableName: 'product_price_schedule_daily',
  underscored: true,
  timestamps: false,
});
