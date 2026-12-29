import { DataTypes } from 'sequelize'
import { sequelize } from '../config/database.js'

export const Beds = sequelize.define('Beds', {
  id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
  garden_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
  user_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
  name: { type: DataTypes.STRING(255), allowNull: false },
  column: { type: DataTypes.INTEGER, allowNull: false },
  created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  updated_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  age : { type: DataTypes.INTEGER, allowNull: true },
  status: {
    type: DataTypes.STRING(50),
    allowNull: true,
    comment: 'Plant status (string, flexible)'
  },
  is_visible: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
    comment: 'Hiển thị luống ở cửa hàng/app khách hàng'
  },
  birth_date: { type: DataTypes.DATE, allowNull: true, comment: 'Ngày sinh của cây' },
}, {
  tableName: 'beds',
  underscored: true,
  timestamps: false
})
