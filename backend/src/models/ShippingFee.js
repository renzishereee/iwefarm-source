import { DataTypes } from 'sequelize'
import { sequelize } from '../config/database.js'

export const ShippingFee = sequelize.define('ShippingFee', {
  id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
  name: { type: DataTypes.STRING(255), allowNull: false },
  name_en: { type: DataTypes.STRING(255), allowNull: true, comment: 'Tên tiếng Anh (i18n); rỗng -> fallback về name' },
  duration: { type: DataTypes.STRING(100), allowNull: false },
  duration_en: { type: DataTypes.STRING(100), allowNull: true, comment: 'Thời gian giao hàng tiếng Anh; rỗng -> fallback về duration' },
  price: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
  is_active: { type: DataTypes.BOOLEAN, defaultValue: true },
  created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  updated_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW }
}, {
  tableName: 'shipping_fees',
  underscored: true,
  timestamps: false
})