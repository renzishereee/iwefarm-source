import { DataTypes } from 'sequelize'
import { sequelize } from '../config/database.js'

export const Category = sequelize.define('Category', {
  id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
  name: { type: DataTypes.STRING(255), allowNull: false },
  name_en: { type: DataTypes.STRING(255), allowNull: true, comment: 'Tên danh mục tiếng Anh' },
  image_url: { type: DataTypes.STRING(1000), allowNull: true },
  
  is_active: { type: DataTypes.BOOLEAN, defaultValue: true },
  type: { type: DataTypes.ENUM('blog', 'product'), allowNull: true, defaultValue: 'product' },

}, {
  tableName: 'categories',
  underscored: true,
  timestamps: false
})

