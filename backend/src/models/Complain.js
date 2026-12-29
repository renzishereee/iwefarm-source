import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const Complain = sequelize.define('Complain', {
    reason: { type: DataTypes.TEXT, allowNull: false },
    sell_order_id: { type: DataTypes.INTEGER, allowNull: false },
    trading_id: { type: DataTypes.INTEGER, allowNull: false },
    created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    status: { type: DataTypes.ENUM('pending', 'processing', 'resolved', 'rejected'), defaultValue: 'pending' },
    resolution: { type: DataTypes.TEXT, allowNull: true },
    handled_by: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true },
    handled_at: { type: DataTypes.DATE, allowNull: true },
    updated_at: { type: DataTypes.DATE, allowNull: true },
}, {
    timestamps: false,
    underscored: true
});
