import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const ProductServiceHistory = sequelize.define('ProductServiceHistory', {
  id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
  service_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
  action: { 
    type: DataTypes.ENUM('create', 'extend', 'cancel', 'expire'), 
    allowNull: false 
  },
  years_added: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
  amount_paid: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true },
  order_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true },
  order_item_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true },
  previous_end_date: { type: DataTypes.DATE, allowNull: true },
  new_end_date: { type: DataTypes.DATE, allowNull: true },
  notes: { type: DataTypes.TEXT, allowNull: true },
  created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW }
}, {
  tableName: 'product_service_histories',
  underscored: true,
  timestamps: false,
  indexes: [
    { fields: ['service_id'] },
    { fields: ['action'] },
    { fields: ['created_at'] }
  ]
});