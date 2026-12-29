import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const CommissionLevel = sequelize.define('CommissionLevel', {
    
  id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
  level: { type: DataTypes.INTEGER, allowNull: false, unique: true },
  created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  updated_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  amount: { type: DataTypes.DECIMAL(20, 3), allowNull: false, defaultValue: 0 },
  name: { type: DataTypes.STRING(255), allowNull: true },
  description: { type: DataTypes.TEXT, allowNull: true },
  direct_percent: { type: DataTypes.DECIMAL(20, 3), allowNull: false, defaultValue: 0 },
  f1_percent: { type: DataTypes.DECIMAL(20, 3), allowNull: false, defaultValue: 0 },
  f2_percent: { type: DataTypes.DECIMAL(20, 3), allowNull: false, defaultValue: 0 },
  f3_percent: { type: DataTypes.DECIMAL(20, 3), allowNull: false, defaultValue: 0 },
  f4_percent: { type: DataTypes.DECIMAL(20, 3), allowNull: false, defaultValue: 0 },
  vip_percent: { type: DataTypes.DECIMAL(20, 3), allowNull: false, defaultValue: 0 },
  vip_share_percent: { type: DataTypes.DECIMAL(20, 3), allowNull: false, defaultValue: 0 },
 
}, {
  tableName: 'commission_levels',
  underscored: true,
  timestamps: false
});
