import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const PlatformFeeSettlement = sequelize.define('PlatformFeeSettlement', {
  id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
  branch_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
  period_start: { type: DataTypes.DATEONLY, allowNull: false },
  period_end: { type: DataTypes.DATEONLY, allowNull: false },
  gross_revenue: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false, defaultValue: 0 },
  fee_percent: { type: DataTypes.DECIMAL(5, 2), allowNull: false },
  fee_amount: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false, defaultValue: 0 },
  rule_breakdown: { type: DataTypes.JSON, allowNull: true },
  status: { type: DataTypes.ENUM('draft', 'confirmed', 'paid', 'cancelled'), allowNull: false, defaultValue: 'draft' },
  calculated_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
  confirmed_at: { type: DataTypes.DATE, allowNull: true },
  paid_at: { type: DataTypes.DATE, allowNull: true },
  created_by: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
  updated_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
}, {
  tableName: 'platform_fee_settlements',
  underscored: true,
  timestamps: false,
  indexes: [{ unique: true, fields: ['branch_id', 'period_start', 'period_end'] }],
});
