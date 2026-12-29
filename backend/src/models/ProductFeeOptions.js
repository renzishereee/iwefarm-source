import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const ProductFeeOptions = sequelize.define('ProductFeeOptions', {
  id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
  age: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
  fee_type: { type: DataTypes.ENUM('care', 'insurance'), allowNull: false },
  years: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
  price: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
  price_percent: { type: DataTypes.DECIMAL(5,2), allowNull: true },
  discount_percent: { type: DataTypes.DECIMAL(5,2), defaultValue: 0 },
  is_active: { type: DataTypes.BOOLEAN, defaultValue: true },
  created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  updated_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW }
}, {
  tableName: 'product_fee_options',
  underscored: true,
  timestamps: false
});
