import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const BonusTreeReward = sequelize.define('BonusTreeReward', {
  id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
  reward_key: { type: DataTypes.STRING(120), allowNull: false, unique: true },
  order_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
  user_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
  tier_percent: { type: DataTypes.DECIMAL(5, 2), allowNull: false, defaultValue: 0 },
  bought_trees: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
  gift_trees: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
  points_refund: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false, defaultValue: 0 },
  status: {
    type: DataTypes.ENUM('granted', 'partial', 'skipped'),
    allowNull: false,
    defaultValue: 'granted',
  },
  metadata: { type: DataTypes.JSON, allowNull: true },
  created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
}, {
  tableName: 'bonus_tree_rewards',
  timestamps: false,
  underscored: true,
  indexes: [
    { unique: true, fields: ['reward_key'] },
    { fields: ['order_id'] },
    { fields: ['user_id'] },
  ],
});

export default BonusTreeReward;
