import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const Conversation = sequelize.define('Conversation', {
  id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
  type: { type: DataTypes.ENUM('support', 'booking', 'branch_direct', 'branch_internal'), allowNull: false },
  branch_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true },
  booking_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true },
  title: { type: DataTypes.STRING(255), allowNull: true },
  created_by: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
  is_closed: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
  created_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
  updated_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
}, {
  tableName: 'conversations',
  underscored: true,
  timestamps: false,
  indexes: [{ fields: ['type', 'branch_id'] }, { fields: ['booking_id'] }],
});
