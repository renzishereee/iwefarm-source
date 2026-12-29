import { DataTypes } from 'sequelize'
import { sequelize } from '../config/database.js'

export const Message = sequelize.define('Message', {
  id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
  from_user_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
  to_user_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true },
  conversation_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true },
  content: { type: DataTypes.TEXT, allowNull: true },
  attachments: { type: DataTypes.JSON, allowNull: true },
  is_read: { type: DataTypes.BOOLEAN, defaultValue: false },
  read_at: { type: DataTypes.DATE, allowNull: true },
  created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  updated_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW }
}, {
  tableName: 'messages',
  underscored: true,
  timestamps: false
})
