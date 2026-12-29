import { DataTypes } from 'sequelize'
import { sequelize } from '../config/database.js'

export const CommissionRule = sequelize.define('CommissionRule', {
  id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
  level_from: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
  distribute_part: { type: DataTypes.JSON, allowNull: false },
  active: { type: DataTypes.BOOLEAN, defaultValue: true }
}, {
  tableName: 'commission_rules',
  underscored: true,
  timestamps: false
})
