import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const SellListing = sequelize.define('SellListing', {
    id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
    user_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
    pct_adjust: { type: DataTypes.DECIMAL(5, 2), allowNull: false, defaultValue: 0 },
    note: { type: DataTypes.TEXT, allowNull: true },
    contact_phone: { type: DataTypes.STRING(50), allowNull: true },
    contact_zalo: { type: DataTypes.STRING(100), allowNull: true },
    contact_telegram: { type: DataTypes.STRING(100), allowNull: true },
    contact_time: { type: DataTypes.STRING(255), allowNull: true },
    status: { type: DataTypes.ENUM('active', 'closed'), defaultValue: 'active' },
    created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    updated_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
}, {
    tableName: 'sell_listings',
    timestamps: false,
    underscored: true,
    indexes: [
        { fields: ['user_id'] },
        { fields: ['status'] },
    ],
});
