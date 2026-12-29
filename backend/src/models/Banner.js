import { DataTypes } from 'sequelize'
import { sequelize } from '../config/database.js'

export const Banner = sequelize.define('Banner', {
  id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
  title: { type: DataTypes.STRING(255), allowNull: true },
  image_url: { type: DataTypes.STRING(1000), allowNull: false },
  link: { type: DataTypes.STRING(1000), allowNull: true },
  start_at: { type: DataTypes.DATE, allowNull: true },
  end_at: { type: DataTypes.DATE, allowNull: true },
  sort_order: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
  is_active: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true }
}, {
  tableName: 'banners',
  underscored: true,
  timestamps: false
})
