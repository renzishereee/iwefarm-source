import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const BedImage = sequelize.define('BedImage', {
  id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
  bed_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
  url: { type: DataTypes.STRING(500), allowNull: false },
  caption: { type: DataTypes.STRING(255), allowNull: true },
  sort_order: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
  is_cover: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
  status: {
    type: DataTypes.ENUM('current', 'archived'),
    allowNull: false,
    defaultValue: 'current',
  },
  batch_at: { type: DataTypes.DATE, allowNull: true },
  uploaded_by: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true },
  archived_at: { type: DataTypes.DATE, allowNull: true },
  created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
}, {
  tableName: 'bed_images',
  timestamps: false,
  underscored: true,
  indexes: [
    { fields: ['bed_id', 'status'] },
    { fields: ['batch_at'] },
  ],
});

export default BedImage;
