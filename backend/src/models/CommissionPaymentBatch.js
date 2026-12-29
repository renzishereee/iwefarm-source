import { DataTypes } from 'sequelize'
import { sequelize } from '../config/database.js'

export const CommissionPaymentBatch = sequelize.define('CommissionPaymentBatch', {
  id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
  code: { type: DataTypes.STRING(50), allowNull: true },
  total_amount: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false, defaultValue: 0 },
  item_count: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
  note: { type: DataTypes.STRING(500), allowNull: true },
  created_by: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true },
  status: { type: DataTypes.ENUM('draft', 'paid'), allowNull: false, defaultValue: 'paid' },
  created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  paid_at: { type: DataTypes.DATE, allowNull: true },
}, {
  tableName: 'commission_payment_batches',
  underscored: true,
  timestamps: false,
})
