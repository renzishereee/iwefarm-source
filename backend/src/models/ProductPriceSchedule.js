import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const ProductPriceSchedule = sequelize.define('ProductPriceSchedule', {
  month_age: {
    type: DataTypes.TINYINT.UNSIGNED,
    primaryKey: true,
    allowNull: false,
    comment: 'Tháng tuổi cây (1–60)',
  },
  base_price: {
    type: DataTypes.BIGINT.UNSIGNED,
    allowNull: false,
    defaultValue: 0,
    comment: 'Giá gốc cây tại tháng này (VNĐ quy đổi thành điểm)',
  },
  updated_at: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
  },
}, {
  tableName: 'product_price_schedule',
  underscored: true,
  timestamps: false,
});
