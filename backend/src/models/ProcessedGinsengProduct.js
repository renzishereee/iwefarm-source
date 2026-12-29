import { DataTypes } from "sequelize";
import { sequelize } from "../config/database.js";

export const ProcessedGinsengProduct = sequelize.define(
  "ProcessedGinsengProduct",
  {
    id: {
      type: DataTypes.BIGINT.UNSIGNED,
      primaryKey: true,
      autoIncrement: true,
    },
    name: { type: DataTypes.STRING(255), allowNull: false },
    name_en: { type: DataTypes.STRING(255), allowNull: true, comment: 'Tên tiếng Anh (i18n); rỗng -> fallback về name' },
    slug: { type: DataTypes.STRING(255), allowNull: false, unique: true },
    description: { type: DataTypes.TEXT, allowNull: true },
    description_en: { type: DataTypes.TEXT, allowNull: true, comment: 'Mô tả tiếng Anh (i18n); rỗng -> fallback về description' },
    price: { type: DataTypes.BIGINT.UNSIGNED, defaultValue: 0 },
    import_price: { type: DataTypes.BIGINT.UNSIGNED, defaultValue: 0 },
    stock: {
      type: DataTypes.INTEGER.UNSIGNED,
      defaultValue: 0,
      comment: "Số lượng sản phẩm trong kho",
    },
    init_selling_price: {
      type: DataTypes.BIGINT.UNSIGNED,
      defaultValue: 0,
      comment: "Giá bán khởi điểm khi bắt đầu bán sản phẩm",
    },
    percent_discount: {
      type: DataTypes.DECIMAL(5, 2), 
      defaultValue: 0,
      comment: 'Phần trăm giảm giá cho sản phẩm này (0-100)'
    },
    tag: { type: DataTypes.STRING(255), allowNull: true },
    tag_en: { type: DataTypes.STRING(255), allowNull: true, comment: 'Nhãn tiếng Anh (i18n); rỗng -> fallback về tag' },
    color: { type: DataTypes.STRING(100), allowNull: true },
    is_featured: { type: DataTypes.BOOLEAN, defaultValue: false },
    featured_order: { type: DataTypes.INTEGER.UNSIGNED, defaultValue: 0 },
   
    user_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
    images: {
      type: DataTypes.JSON,
      allowNull: true,
      get() {
        const raw = this.getDataValue('images');
        if (raw == null) return [];
        if (Array.isArray(raw)) return raw.map((v) => (v == null ? '' : String(v)));
        if (typeof raw === 'string') {
          try {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed)) return parsed.map((v) => (v == null ? '' : String(v)));
            if (typeof parsed === 'string') return [parsed];
          } catch (e) {
            return raw.split(',').map((s) => s.trim()).filter((s) => s.length > 0);
          }
        }
        try {
          return Array.from(raw).map((v) => (v == null ? '' : String(v)));
        } catch (e) {
          return [];
        }
      },
    },
    commission_percent: { 
      type: DataTypes.DECIMAL(5, 2), 
      defaultValue: 0,
      comment: 'Phần trăm hoa hồng cho sản phẩm này (0-100)' 
    },
    is_active: { type: DataTypes.BOOLEAN, defaultValue: true },
    created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    updated_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  },
  {
    tableName: "processed_ginseng_products",
    underscored: true,
    timestamps: false,
  }
);