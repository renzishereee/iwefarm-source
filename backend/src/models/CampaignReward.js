import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const CampaignReward = sequelize.define('CampaignReward', {
  id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
  campaign_code: { type: DataTypes.STRING(100), allowNull: false },
  user_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
  order_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true },
  product_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true },
  discount_amount: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false, defaultValue: 0 },
  status: {
    type: DataTypes.ENUM('reserved', 'claimed', 'cancelled'),
    allowNull: false,
    defaultValue: 'reserved',
  },
  metadata: { type: DataTypes.JSON, allowNull: true },
  claimed_at: { type: DataTypes.DATE, allowNull: true },
  created_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
  updated_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
}, {
  tableName: 'campaign_rewards',
  underscored: true,
  timestamps: false,
  indexes: [
    { unique: true, fields: ['campaign_code', 'user_id'], name: 'uniq_campaign_rewards_campaign_user' },
    { fields: ['order_id'], name: 'idx_campaign_rewards_order_id' },
    { fields: ['status'], name: 'idx_campaign_rewards_status' },
  ],
});
