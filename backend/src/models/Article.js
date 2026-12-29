import { DataTypes } from 'sequelize'
import { sequelize } from '../config/database.js'

export const Article = sequelize.define('Article', {
  id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
  title: { type: DataTypes.STRING(500), allowNull: false },
  slug: { type: DataTypes.STRING(500), allowNull: false, unique: true },
  content: { type: DataTypes.TEXT('long'), allowNull: true },
  excerpt: { type: DataTypes.TEXT, allowNull: true },
  category_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true },
  author_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true },
  published_at: { type: DataTypes.DATE, allowNull: true },
  is_active: { type: DataTypes.BOOLEAN, defaultValue: true },
  image_url: { type: DataTypes.STRING(2048), allowNull: true },
  status: { type: DataTypes.ENUM('draft', 'scheduled', 'published'), allowNull: false, defaultValue: 'published' },
  scheduled_at: { type: DataTypes.DATE, allowNull: true },
  pdf_url: { type: DataTypes.STRING(2048), allowNull: true },
  pdf_generated_at: { type: DataTypes.DATE, allowNull: true },
}, {
  tableName: 'articles',
  underscored: true,
  timestamps: false
})
