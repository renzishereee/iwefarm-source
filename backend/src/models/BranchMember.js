import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const BranchMember = sequelize.define('BranchMember', {
  id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
  branch_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
  user_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
  member_role: {
    type: DataTypes.ENUM('manager', 'staff', 'support'),
    allowNull: false,
    defaultValue: 'staff',
  },
  is_active: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
  created_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
  updated_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
}, {
  tableName: 'branch_members',
  underscored: true,
  timestamps: false,
  indexes: [
    { unique: true, fields: ['branch_id', 'user_id'] },
    { fields: ['user_id', 'is_active'] },
  ],
});
