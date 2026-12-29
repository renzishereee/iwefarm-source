import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const Document = sequelize.define('Document', {
    id_number: { type: DataTypes.STRING, allowNull: false },
    full_name: { type: DataTypes.STRING, allowNull: true },
    dob: { type: DataTypes.DATEONLY, allowNull: true },
    gender: { type: DataTypes.STRING, allowNull: true },
    address: { type: DataTypes.TEXT, allowNull: true },
    issue_date: { type: DataTypes.DATEONLY, allowNull: true },
    expiry_date: { type: DataTypes.DATEONLY, allowNull: true },
    issue_place: { type: DataTypes.STRING, allowNull: true },
    front_image: { type: DataTypes.STRING, allowNull: false },
    behind_image: { type: DataTypes.STRING, allowNull: false },
    type: { type: DataTypes.ENUM('cccd', 'driver-license', 'passport'), allowNull: false },
    user_id: { type: DataTypes.INTEGER, allowNull: false },
    is_approved: { type: DataTypes.ENUM('pending', 'approved', 'rejected'), defaultValue: 'pending' },
    terms_accepted_at: { type: DataTypes.DATE, allowNull: true },
    terms_version: { type: DataTypes.STRING(100), allowNull: true },
    responsibility_accepted: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false }
}, {
    timestamps: false,
    underscored: true
});
