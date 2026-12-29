import { DataTypes } from 'sequelize'
import { sequelize } from '../config/database.js'

export const Setting = sequelize.define('Setting', {
  key: { type: DataTypes.STRING(255), primaryKey: true },
  value: { type: DataTypes.TEXT, allowNull: true },
  description: { type: DataTypes.STRING(500), allowNull: true },
  is_public: { type: DataTypes.BOOLEAN, defaultValue: false },
  type: { type: DataTypes.STRING(50), allowNull: true }
}, {
  tableName: 'settings',
  underscored: true,
  timestamps: false
})
