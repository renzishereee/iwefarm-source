import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const SellOrderPaymentMethod = sequelize.define('SellOrderPaymentMethod', {
    sell_order_id: { type: DataTypes.INTEGER, allowNull: false },
    payment_method: { type: DataTypes.ENUM('banking', 'point'), defaultValue: 'point' },
    banking_id: { type: DataTypes.INTEGER, allowNull: true },
}, {
    timestamps: false,
    underscored: true
});