import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const TradingCartItem = sequelize.define('TradingCartItem', {
    id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
    user_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
    sell_order_id: { type: DataTypes.INTEGER, allowNull: false },
    created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
}, {
    tableName: 'trading_cart_items',
    timestamps: false,
    underscored: true,
    indexes: [
        { unique: true, fields: ['user_id', 'sell_order_id'] },
        { fields: ['user_id'] },
    ],
});
