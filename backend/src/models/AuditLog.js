import { DataTypes } from 'sequelize'
import { sequelize } from '../config/database.js'

export const AuditLog = sequelize.define('AuditLog', {
  id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
  action: { type: DataTypes.STRING(255), allowNull: false },
  actor_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true },
  target: { type: DataTypes.STRING(255), allowNull: true },
  meta: { type: DataTypes.JSON, allowNull: true },
  created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW }
}, {
  tableName: 'audit_logs',
  underscored: true,
  timestamps: false
})
