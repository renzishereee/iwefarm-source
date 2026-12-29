import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const ProductFeeSchedule = sequelize.define('ProductFeeSchedule', {
  id: {
    type: DataTypes.INTEGER.UNSIGNED,
    primaryKey: true,
    autoIncrement: true,
  },
  month_age: {
    type: DataTypes.TINYINT.UNSIGNED,
    allowNull: false,
    comment: 'Tháng tuổi cây (1–60)',
  },
  fee_type: {
    type: DataTypes.ENUM('care', 'guarantee'),
    allowNull: false,
    comment: 'care = chăm sóc+lương+phân bón | guarantee = phí đảm bảo',
  },
  amount: {
    type: DataTypes.BIGINT.UNSIGNED,
    allowNull: false,
    defaultValue: 0,
    comment: 'Số tiền cố định (dùng cho care fee)',
  },
  percent: {
    type: DataTypes.DECIMAL(5, 2),
    allowNull: false,
    defaultValue: 0.00,
    comment: 'Phần trăm tính trên base_price (dùng cho guarantee fee)',
  },
  updated_at: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
  },
}, {
  tableName: 'product_fee_schedule',
  underscored: true,
  timestamps: false,
  indexes: [
    { unique: true, fields: ['month_age', 'fee_type'], name: 'uq_month_fee_type' },
  ],
});
