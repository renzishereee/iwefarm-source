import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const ProductService = sequelize.define('ProductService', {
  id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
  product_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
  user_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
  order_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
  order_item_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
  service_type: { type: DataTypes.ENUM('care', 'insurance'), allowNull: false },
  start_date: { type: DataTypes.DATE, allowNull: false },
  end_date: { type: DataTypes.DATE, allowNull: false },
  years_paid: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
  amount_paid: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
  status: { 
    type: DataTypes.ENUM('active', 'expired', 'cancelled', 'extended'), 
    defaultValue: 'active' 
  },
  is_auto_renewal: { type: DataTypes.BOOLEAN, defaultValue: false },
  renewal_reminder_sent: { type: DataTypes.BOOLEAN, defaultValue: false },
  notes: { type: DataTypes.TEXT, allowNull: true },
  created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  updated_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW }
}, {
  tableName: 'product_services',
  underscored: true,
  timestamps: false,
  indexes: [
    { fields: ['product_id'] },
    { fields: ['user_id'] },
    { fields: ['service_type'] },
    { fields: ['status'] },
    { fields: ['end_date'] },
    { fields: ['product_id', 'user_id', 'service_type'] }
  ]
});