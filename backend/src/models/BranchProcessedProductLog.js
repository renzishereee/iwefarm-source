import { DataTypes } from 'sequelize'
import { sequelize } from '../config/database.js'

export const BranchProcessedProductLog = sequelize.define(
  'BranchProcessedProductLog',
  {
    id: {
      type: DataTypes.BIGINT.UNSIGNED,
      primaryKey: true,
      autoIncrement: true
    },
    branch_processed_product_id: {
      type: DataTypes.BIGINT.UNSIGNED,
      allowNull: false,
      comment: 'ID của BranchProcessedProduct'
    },
    branch_id: {
      type: DataTypes.BIGINT.UNSIGNED,
      allowNull: false,
      comment: 'ID của chi nhánh'
    },
    processed_ginseng_product_id: {
      type: DataTypes.BIGINT.UNSIGNED,
      allowNull: false,
      comment: 'ID của sản phẩm'
    },
    action: {
      type: DataTypes.ENUM('create', 'update', 'delete'),
      allowNull: false,
      comment: 'Loại hành động: create, update, delete'
    },
    actor_id: {
      type: DataTypes.BIGINT.UNSIGNED,
      allowNull: true,
      comment: 'ID của người thực hiện hành động'
    },
    old_values: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Giá trị cũ trước khi update/delete',
      get() {
        const raw = this.getDataValue('old_values');
        if (raw == null) return null;
        if (typeof raw === 'string') {
          try {
            return JSON.parse(raw);
          } catch (e) {
            return raw;
          }
        }
        return raw;
      }
    },
    new_values: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Giá trị mới sau khi create/update',
      get() {
        const raw = this.getDataValue('new_values');
        if (raw == null) return null;
        if (typeof raw === 'string') {
          try {
            return JSON.parse(raw);
          } catch (e) {
            return raw;
          }
        }
        return raw;
      }
    },
    changed_fields: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Danh sách các field bị thay đổi',
      get() {
        const raw = this.getDataValue('changed_fields');
        if (raw == null) return [];
        if (Array.isArray(raw)) return raw;
        if (typeof raw === 'string') {
          try {
            const parsed = JSON.parse(raw);
            return Array.isArray(parsed) ? parsed : [];
          } catch (e) {
            return [];
          }
        }
        return [];
      }
    },
    reason: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: 'Lý do thực hiện thay đổi'
    },
    ip_address: {
      type: DataTypes.STRING(45),
      allowNull: true,
      comment: 'Địa chỉ IP của người thực hiện hành động'
    },
    user_agent: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: 'User Agent của trình duyệt'
    },
    created_at: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
      comment: 'Thời gian log được tạo'
    }
  },
  {
    tableName: 'branch_processed_product_logs',
    underscored: true,
    timestamps: false,
    indexes: [
      {
        fields: ['branch_processed_product_id']
      },
      {
        fields: ['branch_id']
      },
      {
        fields: ['action']
      },
      {
        fields: ['actor_id']
      },
      {
        fields: ['created_at']
      }
    ]
  }
)
