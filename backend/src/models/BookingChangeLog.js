import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const BookingChangeLog = sequelize.define('BookingChangeLog', {
  id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
  booking_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
  actor_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
  action: {
    type: DataTypes.ENUM('created', 'rescheduled', 'status_changed', 'cancelled'),
    allowNull: false,
  },
  old_values: { type: DataTypes.JSON, allowNull: true },
  new_values: { type: DataTypes.JSON, allowNull: true },
  price_difference: { type: DataTypes.BIGINT, allowNull: false, defaultValue: 0 },
  reason: { type: DataTypes.STRING(500), allowNull: true },
  created_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
}, {
  tableName: 'booking_change_logs',
  underscored: true,
  timestamps: false,
  indexes: [{ fields: ['booking_id', 'created_at'] }],
});
