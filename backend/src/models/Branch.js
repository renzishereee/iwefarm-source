import { DataTypes } from 'sequelize'
import { sequelize } from '../config/database.js'

export const Branch = sequelize.define('Branch', {
  id: { 
    type: DataTypes.BIGINT.UNSIGNED, 
    primaryKey: true, 
    autoIncrement: true 
  },
  image_url: { 
    type: DataTypes.STRING(255), 
    allowNull: true 
  },
  name: {
    type: DataTypes.STRING(255),
    allowNull: false,
    validate: {
      len: [2, 255],
      notEmpty: true
    }
  },
  code: {
    type: DataTypes.STRING(20),
    allowNull: false,
    unique: true,
    validate: {
      notEmpty: true
    }
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  address: {
    type: DataTypes.TEXT,
    allowNull: false,
    validate: {
      notEmpty: true
    }
  },
  phone: {
    type: DataTypes.STRING(30),
    allowNull: true
  },
  email: {
    type: DataTypes.STRING(255),
    allowNull: true,
    validate: {
      isEmail: true
    }
  },
  manager_id: {
    type: DataTypes.BIGINT.UNSIGNED,
    allowNull: true,
    comment: 'User ID of branch manager'
  },
  tag: {
    type: DataTypes.STRING(100),
    allowNull: true,
    comment: 'Tag or label for the branch'
  },
  color: {
    type: DataTypes.STRING(7),
    allowNull: true,
    comment: 'Hex color code for the branch'
  },
  created_at: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW
  },
  updated_at: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW
  }
}, {
  tableName: 'branches',
  underscored: true,
  timestamps: false
})
