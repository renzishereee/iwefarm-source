import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const BranchRating = sequelize.define('BranchRating', {
  id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
  branch_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
  booking_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false, unique: true },
  reviewer_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
  rating: { type: DataTypes.TINYINT.UNSIGNED, allowNull: false },
  comment: { type: DataTypes.TEXT, allowNull: true },
  status: { type: DataTypes.ENUM('visible', 'hidden'), allowNull: false, defaultValue: 'visible' },
  moderated_by: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true },
  moderated_at: { type: DataTypes.DATE, allowNull: true },
  moderation_note: { type: DataTypes.STRING(500), allowNull: true },
  created_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
  updated_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
}, {
  tableName: 'branch_ratings',
  underscored: true,
  timestamps: false,
  indexes: [{ fields: ['branch_id', 'status'] }, { unique: true, fields: ['booking_id', 'reviewer_id'] }],
});
