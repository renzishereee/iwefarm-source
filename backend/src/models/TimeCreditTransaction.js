import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const TimeCreditTransaction = sequelize.define('TimeCreditTransaction', {
  id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
  user_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
  amount_minutes: { type: DataTypes.INTEGER, allowNull: false },
  balance_after: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
  type: {
    type: DataTypes.ENUM('referral_earned', 'booking_spent', 'booking_refund', 'adjustment'),
    allowNull: false,
  },
  source_type: { type: DataTypes.STRING(50), allowNull: true },
  source_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true },
  idempotency_key: { type: DataTypes.STRING(191), allowNull: false, unique: true },
  note: { type: DataTypes.STRING(500), allowNull: true },
  created_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
}, {
  tableName: 'time_credit_transactions',
  underscored: true,
  timestamps: false,
  indexes: [{ fields: ['user_id', 'created_at'] }],
});
