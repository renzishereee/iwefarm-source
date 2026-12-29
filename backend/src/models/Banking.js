import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const Banking = sequelize.define('Banking', {
    account_name: { type: DataTypes.STRING, allowNull: false },
    account_number: { type: DataTypes.STRING, allowNull: false },
    bank_name: { type: DataTypes.STRING, allowNull: false },
    user_id: { type: DataTypes.INTEGER, allowNull: false },
}, {
    timestamps: false,
    underscored: true
});
