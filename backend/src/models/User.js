import bcrypt from 'bcrypt'
import { DataTypes } from 'sequelize'
import { sequelize } from '../config/database.js'

export const User = sequelize.define('User', {
  id: {
    type: DataTypes.BIGINT.UNSIGNED,
    primaryKey: true,
    autoIncrement: true
  },
  full_name: { type: DataTypes.STRING(255), allowNull: true },
  avatar_url: { type: DataTypes.STRING(1000), allowNull: true },
  gender: { type: DataTypes.ENUM('male','female','other'), allowNull: true },
  dob: { type: DataTypes.DATEONLY, allowNull: true },
  address: { 
      type: DataTypes.JSON, 
      allowNull: true, 
      defaultValue: [],
      get() {
        const rawValue = this.getDataValue('address');
        if (!rawValue) return [];
        
        if (Array.isArray(rawValue)) return rawValue;
        
        if (typeof rawValue === 'string') {
          try {
            const parsed = JSON.parse(rawValue);
            return Array.isArray(parsed) ? parsed : [];
          } catch (e) {
            return [];
          }
        }
        
        return [];
      }
    },
  bio: { type: DataTypes.TEXT, allowNull: true },
  email: { type: DataTypes.STRING(255), unique: true, allowNull: true },
  language: { type: DataTypes.STRING(5), allowNull: false, defaultValue: 'vi', comment: 'Ngôn ngữ ưa thích để tạo thông báo (vi/en)' },
  phone: { type: DataTypes.STRING(30), unique: true, allowNull: true },
  password: { type: DataTypes.STRING(255), allowNull: true },
  pin: { type: DataTypes.STRING(255), allowNull: true },
  pin_enabled: { type: DataTypes.BOOLEAN, defaultValue: false },
  role: { type: DataTypes.ENUM('admin', 'provider', 'user','staff', 'manager'), defaultValue: 'user' },
  is_active: { type: DataTypes.BOOLEAN, defaultValue: true },
  is_verify_email: { type: DataTypes.BOOLEAN, defaultValue: false },
  is_approve_by_admin: { type: DataTypes.BOOLEAN, defaultValue: true },
  referral_code: { type: DataTypes.STRING(64), unique: true },
  referred_by: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true },
  parent_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true },
  rank_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
  agent_role: { type: DataTypes.ENUM('customer', 'ctv', 'dai_ly', 'tong_dai_ly'), allowNull: false, defaultValue: 'customer' },
  agent_role_updated_at: { type: DataTypes.DATE, allowNull: true },
  fcm_token: { type: DataTypes.TEXT, allowNull: true },
  signature_image: { type: DataTypes.TEXT('medium'), allowNull: true },
  completed_trades_count: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
  seller_verified_type: { type: DataTypes.ENUM('none', 'garden', 'investor'), allowNull: false, defaultValue: 'none' },
  rating_avg: { type: DataTypes.DECIMAL(2, 1), allowNull: true },
  rating_count: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
  updated_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
  created_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
  register_by: { type: DataTypes.ENUM('email', 'phone'), allowNull: false },
  is_deleted: { type: DataTypes.BOOLEAN, defaultValue: false },
  deleted_by: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true },
  deleted_at: { type: DataTypes.DATE, allowNull: true },
  permissions: { 
    type: DataTypes.JSON, 
    allowNull: true, 
    defaultValue: null,
    comment: 'Custom permissions override. null = use role defaults'
  }
  
}, {
  tableName: 'users',
  underscored: true,
  timestamps: false,
  defaultScope: {
    attributes: {
      exclude: ['password', 'pin']
    }
  },
  scopes: {
    withPassword: {
      attributes: {
        exclude: ['pin']
      }
    },
    withPin: {
      attributes: {
        exclude: ['password']
      }
    },
    withAuth: {
      attributes: {
        include: ['password', 'pin']
      }
    }
  },
  hooks: {
    beforeCreate: async (user) => {
      if (user.password) {
        const salt = await bcrypt.genSalt(10)
        user.password = await bcrypt.hash(user.password, salt)
      }
    },
    beforeUpdate: async (user) => {
      if (user.changed('password')) {
        const salt = await bcrypt.genSalt(10)
        user.password = await bcrypt.hash(user.password, salt)
      }
    }
  }
})
