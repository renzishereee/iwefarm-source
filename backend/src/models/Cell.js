import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const Cell = sequelize.define('Cell', {
  id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
  bed_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
  number: { type: DataTypes.INTEGER, allowNull: false },
  created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  updated_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW }
}, {
  tableName: 'cells',
  underscored: true,
  timestamps: false
});
