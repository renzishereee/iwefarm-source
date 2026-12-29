import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const Referral = sequelize.define('Referral', {
  id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
  referrer_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
  referred_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
  level: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
  created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  updated_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW }
}, {
  tableName: 'referrals',
  underscored: true,
  timestamps: false
});
