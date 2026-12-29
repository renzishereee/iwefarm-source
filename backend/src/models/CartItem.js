import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';
import { Cart } from './Cart.js';

export const CartItem = sequelize.define('CartItem', {
  id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
  cart_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
  item_type: { type: DataTypes.ENUM('product', 'processed_ginseng_product'), allowNull: false },
  item_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
  quantity: { type: DataTypes.INTEGER.UNSIGNED, defaultValue: 1 },
  care_fee_option_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true },
  insurance_fee_option_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true },
  created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  updated_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW }
}, {
  tableName: 'cart_items',
  underscored: true,
  timestamps: false
});

CartItem.belongsTo(Cart, { foreignKey: 'cart_id' });
Cart.hasMany(CartItem, { foreignKey: 'cart_id' });
