import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const BookingPriceAdjustment = sequelize.define('BookingPriceAdjustment', {
  id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
  booking_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
  change_log_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false, unique: true },
  type: { type: DataTypes.ENUM('additional_charge', 'refund'), allowNull: false },
  amount: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
  status: { type: DataTypes.ENUM('pending', 'settled', 'cancelled'), allowNull: false, defaultValue: 'pending' },
  settled_by: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true },
  settled_at: { type: DataTypes.DATE, allowNull: true },
  created_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
}, {
  tableName: 'booking_price_adjustments',
  underscored: true,
  timestamps: false,
  indexes: [{ fields: ['booking_id', 'status'] }],
});
