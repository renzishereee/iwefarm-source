import { DataTypes } from 'sequelize'
import { sequelize } from '../config/database.js'

export const CommissionLog = sequelize.define('CommissionLog', {
  id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
  order_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true },
  from_user_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
  to_user_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
  level: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
  amount: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
  calculated_meta: { type: DataTypes.JSON, allowNull: true },
  status: { type: DataTypes.ENUM('provisional', 'awaiting_approval', 'approved', 'paid', 'void'), allowNull: false, defaultValue: 'paid' },
  approved_by: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true },
  approved_at: { type: DataTypes.DATE, allowNull: true },
  paid_at: { type: DataTypes.DATE, allowNull: true },
  payment_batch_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true },
  void_reason: { type: DataTypes.STRING(255), allowNull: true },
  created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW }
}, {
  tableName: 'commission_logs',
  underscored: true,
  timestamps: false
})
