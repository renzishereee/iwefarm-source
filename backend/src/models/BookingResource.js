import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const BookingResource = sequelize.define('BookingResource', {
  id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
  branch_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
  name: { type: DataTypes.STRING(255), allowNull: false },
  code: { type: DataTypes.STRING(64), allowNull: false },
  capacity: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, defaultValue: 1 },
  hourly_rate: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false, defaultValue: 0 },
  is_active: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
  created_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
  updated_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
}, {
  tableName: 'booking_resources',
  underscored: true,
  timestamps: false,
  indexes: [
    { unique: true, fields: ['branch_id', 'code'] },
    { fields: ['branch_id', 'is_active'] },
  ],
});
