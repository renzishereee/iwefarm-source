import { DataTypes } from 'sequelize'
import { sequelize } from '../config/database.js'

export const PaymentMethod = sequelize.define('PaymentMethod', {
  id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
  name: { type: DataTypes.STRING(255), allowNull: false },
  name_en: { type: DataTypes.STRING(255), allowNull: true, comment: 'Tên tiếng Anh (i18n); rỗng -> fallback về name' },
  code: { type: DataTypes.STRING(100), allowNull: false, unique: true },
  image_url: { type: DataTypes.STRING(2048), allowNull: true },
  active: { type: DataTypes.BOOLEAN, defaultValue: false }
}, {
  tableName: 'payment_methods',
  underscored: true,
  timestamps: false
})
