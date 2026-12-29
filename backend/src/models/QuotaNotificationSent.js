import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const QuotaNotificationSent = sequelize.define('QuotaNotificationSent', {
  id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
  user_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
  period_key: { type: DataTypes.STRING(10), allowNull: false },
  kind: { type: DataTypes.ENUM('near', 'reached', 'at_risk'), allowNull: false },
  created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
}, {
  tableName: 'quota_notifications_sent',
  underscored: true,
  timestamps: false,
});
