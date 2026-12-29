import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const TradingReview = sequelize.define('TradingReview', {
    id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
    trading_id: { type: DataTypes.INTEGER, allowNull: false },
    reviewer_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
    seller_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
    reviewee_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true },
    direction: {
        type: DataTypes.ENUM('buyer_to_seller', 'seller_to_buyer'),
        defaultValue: 'buyer_to_seller',
    },
    rating: { type: DataTypes.TINYINT.UNSIGNED, allowNull: false },
    comment: { type: DataTypes.TEXT, allowNull: true },
    created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
}, {
    tableName: 'trading_reviews',
    timestamps: false,
    underscored: true,
    indexes: [
        { unique: true, fields: ['trading_id', 'reviewer_id'] },
        { fields: ['seller_id'] },
    ],
});
