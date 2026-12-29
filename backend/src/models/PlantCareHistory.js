import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const PlantCareHistory = sequelize.define('PlantCareHistory', {
  id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
  scope: {
    type: DataTypes.ENUM('bed', 'product'),
    allowNull: false,
    defaultValue: 'bed',
    comment: 'bed: lịch sử chung của luống, product: lịch sử riêng của cây',
  },
  bed_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true },
  product_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true },
  created_by: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true },
  title: { type: DataTypes.STRING(255), allowNull: false },
  description: { type: DataTypes.TEXT, allowNull: true },
  care_date: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
  status: { type: DataTypes.STRING(100), allowNull: true },
  note: { type: DataTypes.TEXT, allowNull: true },
  images: {
    type: DataTypes.JSON,
    allowNull: true,
    get() {
      const raw = this.getDataValue('images');
      if (raw == null) return [];
      if (Array.isArray(raw)) return raw.map((value) => String(value)).filter(Boolean);
      if (typeof raw === 'string') {
        try {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) return parsed.map((value) => String(value)).filter(Boolean);
          if (typeof parsed === 'string') return [parsed];
        } catch (error) {
          return raw.split(',').map((value) => value.trim()).filter(Boolean);
        }
      }
      return [];
    },
  },
  created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  updated_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
}, {
  tableName: 'plant_care_histories',
  underscored: true,
  timestamps: false,
  indexes: [
    { fields: ['scope'] },
    { fields: ['bed_id'] },
    { fields: ['product_id'] },
    { fields: ['care_date'] },
  ],
});
