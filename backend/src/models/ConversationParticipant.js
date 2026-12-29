import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const ConversationParticipant = sequelize.define('ConversationParticipant', {
  id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
  conversation_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
  user_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
  last_read_at: { type: DataTypes.DATE, allowNull: true },
  joined_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
  left_at: { type: DataTypes.DATE, allowNull: true },
}, {
  tableName: 'conversation_participants',
  underscored: true,
  timestamps: false,
  indexes: [{ unique: true, fields: ['conversation_id', 'user_id'] }, { fields: ['user_id', 'left_at'] }],
});
