import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const AgentQuota = sequelize.define('AgentQuota', {
  id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
  agent_role: { type: DataTypes.ENUM('customer', 'ctv', 'dai_ly', 'tong_dai_ly'), allowNull: false },
  period_type: { type: DataTypes.ENUM('quarter', 'month'), allowNull: false, defaultValue: 'quarter' },
  target_amount: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false, defaultValue: 0 },
  warn_threshold_percent: { type: DataTypes.TINYINT.UNSIGNED, allowNull: false, defaultValue: 80 },
  risk_days_left: { type: DataTypes.TINYINT.UNSIGNED, allowNull: false, defaultValue: 14 },
  is_active: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
  updated_by: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true },
  created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  updated_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
}, {
  tableName: 'agent_quotas',
  underscored: true,
  timestamps: false,
});
