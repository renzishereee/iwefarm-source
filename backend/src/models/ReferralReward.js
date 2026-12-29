import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const ReferralReward = sequelize.define('ReferralReward', {
  id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
  referrer_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
  referred_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false, unique: true },
  minutes_each: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, defaultValue: 60 },
  status: { type: DataTypes.ENUM('granted', 'reversed'), allowNull: false, defaultValue: 'granted' },
  granted_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
  reversed_at: { type: DataTypes.DATE, allowNull: true },
}, {
  tableName: 'referral_rewards',
  underscored: true,
  timestamps: false,
  indexes: [{ unique: true, fields: ['referred_id'] }, { fields: ['referrer_id'] }],
});
