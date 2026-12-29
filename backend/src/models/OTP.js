import { DataTypes } from 'sequelize'
import { sequelize } from '../config/database.js'

export const OTP = sequelize.define('OTP', {
  id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
  user_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true },
  phone: { type: DataTypes.STRING(50), allowNull: true },
  code: { type: DataTypes.STRING(20), allowNull: false },
  expires_at: { type: DataTypes.DATE, allowNull: false },
  used: { type: DataTypes.BOOLEAN, defaultValue: false },
  created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW }
}, {
  tableName: 'otps',
  underscored: true,
  timestamps: false
})
