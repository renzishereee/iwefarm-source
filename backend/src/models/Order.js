import { DataTypes } from 'sequelize'
import { sequelize } from '../config/database.js'

export const Order = sequelize.define('Order', {
  id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
  order_no: { type: DataTypes.STRING(100), unique: true },
  user_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
  type: { type: DataTypes.ENUM('product', 'processed_ginseng'), defaultValue: 'product', comment: 'Loại order: product (sản phẩm thường) hoặc processed_ginseng (sâm chế biến)' },
  status: { type: DataTypes.ENUM('pending','paid','processing','completed','cancelled','refunded'), defaultValue: 'pending' },
  total_amount: { type: DataTypes.BIGINT.UNSIGNED, defaultValue: 0 },
  subtotal: { type: DataTypes.BIGINT.UNSIGNED, defaultValue: 0, comment: 'Tổng giá trị hàng + phí (chưa VAT, chưa shipping)' },
  vat_amount: { type: DataTypes.BIGINT.UNSIGNED, defaultValue: 0, comment: 'Tổng VAT của toàn đơn' },
  shipping_address: { type: DataTypes.TEXT, allowNull: true },
  shipping_fee: { type: DataTypes.BIGINT.UNSIGNED, defaultValue: 0 },
  shipping_fee_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true },
  delivery_status: { type: DataTypes.STRING(50), allowNull: true },
  payment_method_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true },
  note: { type: DataTypes.TEXT, allowNull: true },
  customer_name: { type: DataTypes.STRING(100), allowNull: true },
  customer_phone: { type: DataTypes.STRING(20), allowNull: true },
  customer_email: { type: DataTypes.STRING(100), allowNull: true },
  terms_accepted_at: { type: DataTypes.DATE, allowNull: true },
  terms_version: { type: DataTypes.STRING(100), allowNull: true },
  terms_document_url: { type: DataTypes.STRING(500), allowNull: true },
  paid_at: { type: DataTypes.DATE, allowNull: true },
  created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW }
}, {
  tableName: 'orders',
  underscored: true,
  timestamps: false
})
