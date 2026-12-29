import { DataTypes } from 'sequelize'
import { sequelize } from '../config/database.js'

export const Seo = sequelize.define('Seo', {
  id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
  page: { type: DataTypes.STRING(255), allowNull: false },
  title: { type: DataTypes.STRING(255), allowNull: true },
  meta_description: { type: DataTypes.TEXT, allowNull: true },
  meta_keywords: { type: DataTypes.STRING(512), allowNull: true },
  meta_image: { type: DataTypes.STRING(512), allowNull: true },
}, {
  tableName: 'seos',
  underscored: true,
  timestamps: false
})
