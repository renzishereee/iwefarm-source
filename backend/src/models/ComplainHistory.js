import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const ComplainHistory = sequelize.define('ComplainHistory', {
    id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
    complain_id: { type: DataTypes.INTEGER, allowNull: false },
    action: { type: DataTypes.STRING(50), allowNull: false },
    from_status: { type: DataTypes.STRING(30), allowNull: true },
    to_status: { type: DataTypes.STRING(30), allowNull: true },
    note: { type: DataTypes.TEXT, allowNull: true },
    actor_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true },
    actor_role: { type: DataTypes.STRING(30), allowNull: true },
    created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
}, {
    tableName: 'complain_histories',
    timestamps: false,
    underscored: true,
});

export default ComplainHistory;
