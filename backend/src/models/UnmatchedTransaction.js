import { DataTypes } from 'sequelize'
import { sequelize } from '../config/database.js'

export const UnmatchedTransaction = sequelize.define('UnmatchedTransaction', {
  id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
  sepay_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true, unique: true },
  gateway: { type: DataTypes.STRING(50), allowNull: true },
  transaction_date: { type: DataTypes.DATE, allowNull: true },
  account_number: { type: DataTypes.STRING(50), allowNull: true },
  sub_account: { type: DataTypes.STRING(50), allowNull: true },
  code: { type: DataTypes.STRING(100), allowNull: true },
  content: { type: DataTypes.TEXT, allowNull: true },
  transfer_type: { type: DataTypes.STRING(10), allowNull: true },
  transfer_amount: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false, defaultValue: 0 },
  reference_code: { type: DataTypes.STRING(100), allowNull: true },
  accumulated: { type: DataTypes.BIGINT, allowNull: true },
  raw_payload: { type: DataTypes.JSON, allowNull: true },
  status: {
    type: DataTypes.ENUM('unmatched', 'matched', 'ignored'),
    allowNull: false,
    defaultValue: 'unmatched',
  },
  matched_order_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true },
  matched_by: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true },
  matched_at: { type: DataTypes.DATE, allowNull: true },
  note: { type: DataTypes.STRING(500), allowNull: true },
}, {
  tableName: 'unmatched_transactions',
  underscored: true,
  timestamps: true,
})
