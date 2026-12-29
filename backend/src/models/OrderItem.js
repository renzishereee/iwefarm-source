import { DataTypes } from 'sequelize'
import { sequelize } from '../config/database.js'

export const OrderItem = sequelize.define('OrderItem', {
  id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
  order_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
  product_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true },
  source_product_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true },
  processed_ginseng_product_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true },
  branch_processed_product_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true },
  quantity: { type: DataTypes.INTEGER.UNSIGNED, defaultValue: 1 },
  unit_price: { type: DataTypes.BIGINT.UNSIGNED, defaultValue: 0 },
  total_price: { type: DataTypes.BIGINT.UNSIGNED, defaultValue: 0 },
  care_fee: { type: DataTypes.BIGINT.UNSIGNED, defaultValue: 0, comment: 'Phí chăm sóc (chưa VAT)' },
  insurance_fee: { type: DataTypes.BIGINT.UNSIGNED, defaultValue: 0, comment: 'Phí bảo vệ (chưa VAT)' },
  vat_amount: { type: DataTypes.BIGINT.UNSIGNED, defaultValue: 0, comment: 'Tổng VAT của line item' },
  plant_vat: { type: DataTypes.BIGINT.UNSIGNED, defaultValue: 0, comment: 'VAT của giá cây (5%)' },
  care_vat: { type: DataTypes.BIGINT.UNSIGNED, defaultValue: 0, comment: 'VAT của phí chăm sóc (10%)' },
  insurance_vat: { type: DataTypes.BIGINT.UNSIGNED, defaultValue: 0, comment: 'VAT của phí bảo vệ (10%)' },
  is_gift: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
  care_fee_option_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true },
  insurance_fee_option_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true },
}, {
  tableName: 'order_items',
  underscored: true,
  timestamps: false
})
