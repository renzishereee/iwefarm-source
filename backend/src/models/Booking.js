import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const Booking = sequelize.define('Booking', {
  id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
  booking_no: { type: DataTypes.STRING(64), allowNull: false, unique: true },
  user_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
  branch_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
  resource_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
  start_at: { type: DataTypes.DATE, allowNull: false },
  end_at: { type: DataTypes.DATE, allowNull: false },
  duration_minutes: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
  base_amount: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false, defaultValue: 0 },
  credit_minutes_used: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
  payable_amount: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false, defaultValue: 0 },
  status: {
    type: DataTypes.ENUM('pending', 'confirmed', 'completed', 'cancelled'),
    allowNull: false,
    defaultValue: 'pending',
  },
  note: { type: DataTypes.TEXT, allowNull: true },
  created_by: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
  cancelled_at: { type: DataTypes.DATE, allowNull: true },
  completed_at: { type: DataTypes.DATE, allowNull: true },
  created_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
  updated_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
}, {
  tableName: 'bookings',
  underscored: true,
  timestamps: false,
  indexes: [
    { fields: ['resource_id', 'start_at', 'end_at', 'status'] },
    { fields: ['user_id', 'created_at'] },
    { fields: ['branch_id', 'start_at'] },
  ],
});
