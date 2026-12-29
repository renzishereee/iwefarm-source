import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const Favorite = sequelize.define('Favorite', {
    id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
    user_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
    target_type: { type: DataTypes.ENUM('product', 'seller'), allowNull: false },
    target_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
    created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
}, {
    tableName: 'favorites',
    timestamps: false,
    underscored: true,
    indexes: [
        { unique: true, fields: ['user_id', 'target_type', 'target_id'] },
        { fields: ['target_type', 'target_id'] },
    ],
});
