import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const Trading = sequelize.define('Trading', {
    transfer_image: { type: DataTypes.STRING, allowNull: true },
    proof_reject_count: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
    transfer_date: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    trading_quantity: { type: DataTypes.INTEGER, allowNull: false },
    buy_order_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true },
    sell_order_id: { type: DataTypes.INTEGER, allowNull: true },
    user_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true },
    status: { type: DataTypes.ENUM('trading', 'cancelled', 'completed'), defaultValue: 'trading' },
    transfer_content: { type: DataTypes.STRING, allowNull: true },
    matched_price: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true },
    matched_at: { type: DataTypes.DATE, allowNull: true },
    payment_deadline: { type: DataTypes.DATE, allowNull: true },
    tax_terms_accepted_at: { type: DataTypes.DATE, allowNull: true },
    created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    paid_at: { type: DataTypes.DATE, allowNull: true },
    confirmed_at: { type: DataTypes.DATE, allowNull: true },
    completed_at: { type: DataTypes.DATE, allowNull: true },
    cancelled_at: { type: DataTypes.DATE, allowNull: true },
    cancel_reason: { type: DataTypes.STRING, allowNull: true },
    settle_method: { type: DataTypes.ENUM('point', 'banking'), allowNull: true },
    match_type: { type: DataTypes.ENUM('manual', 'auto'), defaultValue: 'manual' },
}, {
    timestamps: false,
    underscored: true
});
