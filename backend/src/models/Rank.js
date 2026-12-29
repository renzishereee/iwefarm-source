import { DataTypes } from 'sequelize'
import { sequelize } from '../config/database.js'

export const Rank = sequelize.define('Rank', {
  id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
  code: { type: DataTypes.STRING(50), unique: true },
  name: { type: DataTypes.STRING(255), allowNull: false },
  level: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, unique: true },
  required_revenue: { type: DataTypes.BIGINT.UNSIGNED, defaultValue: 0 },
  color: { type: DataTypes.STRING(7), defaultValue: '#000000' },
  created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  updated_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW }
}, {
  tableName: 'ranks',
  underscored: true,
  timestamps: false
})
