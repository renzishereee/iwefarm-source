import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const BuyOrder = sequelize.define('BuyOrder', {
  id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
  user_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false, comment: 'Người tạo lệnh mua' },
  plant_type: { type: DataTypes.STRING(50), allowNull: false, defaultValue: 'ginseng' },
  match_mode: {
    type: DataTypes.ENUM('auto', 'manual'),
    allowNull: false,
    defaultValue: 'auto',
  },
  age: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true, comment: 'Tuổi cây mong muốn' },
  plant_status: { type: DataTypes.STRING(100), allowNull: true, comment: 'Trạng thái cây mong muốn nếu có' },
  price: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
  pct_adjust: { type: DataTypes.DECIMAL(5, 2), allowNull: true },
  quantity: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, defaultValue: 1 },
  remaining_quantity: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, defaultValue: 1 },
  trading_time: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, defaultValue: 30 },
  duration_days: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, defaultValue: 7 },
  payment_method: {
    type: DataTypes.ENUM('point', 'banking'),
    allowNull: false,
    defaultValue: 'point',
  },
  note: { type: DataTypes.TEXT, allowNull: true },
  points_alert_at: { type: DataTypes.DATE, allowNull: true },
  match_alert_at: { type: DataTypes.DATE, allowNull: true },
  status: {
    type: DataTypes.ENUM('active', 'partially_matched', 'matched', 'completed', 'cancelled'),
    allowNull: false,
    defaultValue: 'active',
  },
  created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  updated_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
}, {
  tableName: 'buy_orders',
  underscored: true,
  timestamps: false,
  indexes: [
    { fields: ['user_id'] },
    { fields: ['age'] },
    { fields: ['status'] },
    { fields: ['remaining_quantity'] },
  ],
});
