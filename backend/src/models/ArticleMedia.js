import { DataTypes } from 'sequelize'
import { sequelize } from '../config/database.js'

export const ArticleMedia = sequelize.define('ArticleMedia', {
  id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
  article_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
  type: { type: DataTypes.ENUM('image', 'video'), allowNull: false, defaultValue: 'image' },

  url: { type: DataTypes.STRING(2048), allowNull: false },
  original_url: { type: DataTypes.STRING(2048), allowNull: true },
  thumbnail_url: { type: DataTypes.STRING(2048), allowNull: true },
  medium_url: { type: DataTypes.STRING(2048), allowNull: true },

  width: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
  height: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
  size_bytes: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true },
  original_size_bytes: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true },
  duration_ms: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
  mime: { type: DataTypes.STRING(100), allowNull: true },
  caption: { type: DataTypes.STRING(500), allowNull: true },

  sort_order: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
  is_cover: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },

  created_at: { type: DataTypes.DATE, allowNull: true },
  updated_at: { type: DataTypes.DATE, allowNull: true },
}, {
  tableName: 'article_media',
  underscored: true,
  timestamps: false,
})

export default ArticleMedia
