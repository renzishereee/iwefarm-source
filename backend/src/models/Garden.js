import { DataTypes } from 'sequelize'
import { sequelize } from '../config/database.js'

export const Garden = sequelize.define('Garden', {
  id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
  user_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
  name: { type: DataTypes.STRING(255), allowNull: false },
  location: { type: DataTypes.TEXT, allowNull: true },
  image_url: { type: DataTypes.STRING(1000), allowNull: true },
  description: { type: DataTypes.TEXT, allowNull: true },
  created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  updated_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW }
}, {
  tableName: 'gardens',
  underscored: true,
  timestamps: false
})
