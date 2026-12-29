import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const TimeWallet = sequelize.define('TimeWallet', {
  user_id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true },
  balance_minutes: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
  updated_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
  created_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
}, {
  tableName: 'time_wallets',
  underscored: true,
  timestamps: false,
});
