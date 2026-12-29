import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const RankCondition = sequelize.define('RankCondition', {
  id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
  rank: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, unique: true },
  required_personal_sales: { type: DataTypes.BIGINT, allowNull: false, defaultValue: 0 },
  required_team_sales: { type: DataTypes.BIGINT, allowNull: true },
  required_f1_count: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
  required_f1_level: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
  created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  updated_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW }
}, {
  tableName: 'rank_conditions',
  underscored: true,
  timestamps: false
});
