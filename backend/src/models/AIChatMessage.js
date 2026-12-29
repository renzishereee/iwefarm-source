import { DataTypes } from 'sequelize'
import { sequelize } from '../config/database.js'

export const AIChatMessage = sequelize.define('AIChatMessage', {
  id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
  session_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
  user_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true },
  role: { type: DataTypes.ENUM('user', 'assistant', 'system'), allowNull: false },
  content: { type: DataTypes.TEXT, allowNull: false },
  model: { type: DataTypes.STRING(100), allowNull: true },
  usage: { type: DataTypes.JSON, allowNull: true },
  metadata: { type: DataTypes.JSON, allowNull: true },
  created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW }
}, {
  tableName: 'ai_chat_messages',
  underscored: true,
  timestamps: false
})
