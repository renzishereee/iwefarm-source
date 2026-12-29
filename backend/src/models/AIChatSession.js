import { DataTypes } from 'sequelize'
import { sequelize } from '../config/database.js'

export const AIChatSession = sequelize.define('AIChatSession', {
  id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
  user_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true },
  title: { type: DataTypes.STRING(255), allowNull: true },
  source: { type: DataTypes.ENUM('app', 'web', 'admin', 'unknown'), defaultValue: 'unknown' },
  metadata: { type: DataTypes.JSON, allowNull: true },
  created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  updated_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW }
}, {
  tableName: 'ai_chat_sessions',
  underscored: true,
  timestamps: false
})
