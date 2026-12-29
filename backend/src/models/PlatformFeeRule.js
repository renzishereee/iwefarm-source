import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const PlatformFeeRule = sequelize.define('PlatformFeeRule', {
  id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
  branch_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
  percent: { type: DataTypes.DECIMAL(5, 2), allowNull: false },
  effective_from: { type: DataTypes.DATE, allowNull: false },
  effective_to: { type: DataTypes.DATE, allowNull: true },
  changed_by: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
  change_reason: { type: DataTypes.STRING(500), allowNull: true },
  created_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
}, {
  tableName: 'platform_fee_rules',
  underscored: true,
  timestamps: false,
  indexes: [{ fields: ['branch_id', 'effective_from', 'effective_to'] }],
});
