import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const SellOrder = sequelize.define('SellOrder', {
    price: { type: DataTypes.INTEGER, allowNull: false },
    pct_adjust: { type: DataTypes.DECIMAL(5, 2), allowNull: true },
    listing_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true },
    quantity: { type: DataTypes.INTEGER, allowNull: false },
    remaining_quantity: { type: DataTypes.INTEGER, allowNull: false },
    trading_time: { type: DataTypes.INTEGER, allowNull: false },
    status: { type: DataTypes.ENUM('active', 'banking_transfering', 'waiting_for_confirmation', 'completed', 'cancelled'), defaultValue: 'active' },
    created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    updated_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    user_id: { type: DataTypes.INTEGER, allowNull: true }
}, {
    timestamps: false,
    underscored: true
});
