import { DataTypes } from "sequelize";
import { sequelize } from "../config/database.js";

export const Product = sequelize.define(
  "Product",
  {
    id: {
      type: DataTypes.BIGINT.UNSIGNED,
      primaryKey: true,
      autoIncrement: true,
    },
    code: { type: DataTypes.STRING(100), allowNull: true, unique: true },
    name: { type: DataTypes.STRING(255), allowNull: false },
    name_en: { type: DataTypes.STRING(255), allowNull: true, comment: 'Tên tiếng Anh (i18n); rỗng -> fallback về name' },
    slug: { type: DataTypes.STRING(255), allowNull: false, unique: true },
    description: { type: DataTypes.TEXT, allowNull: true },
    description_en: { type: DataTypes.TEXT, allowNull: true, comment: 'Mô tả tiếng Anh (i18n); rỗng -> fallback về description' },
    price: { type: DataTypes.BIGINT.UNSIGNED, defaultValue: 0 },
    stock: {
      type: DataTypes.INTEGER.UNSIGNED,
      defaultValue: 0,
      comment: "Số lượng sản phẩm trong kho",
    },
    parent_product_id: {
      type: DataTypes.BIGINT.UNSIGNED,
      allowNull: true,
      comment: 'Product cha dùng để gom nhiều cây cùng loại/luống thành 1 sản phẩm hiển thị'
    },
    inventory_status: {
      type: DataTypes.STRING(50),
      defaultValue: 'available',
      comment: 'available/reserved/sold cho cây cụ thể trong luống'
    },
    reserved_order_id: {
      type: DataTypes.BIGINT.UNSIGNED,
      allowNull: true,
      comment: 'Đơn hàng đang giữ cây này'
    },
    reserved_at: {
      type: DataTypes.DATE,
      allowNull: true,
      comment: 'Thời điểm cây được giữ cho đơn pending'
    },
    sold_at: {
      type: DataTypes.DATE,
      allowNull: true,
      comment: 'Thời điểm cây được bán thành công'
    },
    import_price: { type: DataTypes.BIGINT.UNSIGNED, defaultValue: 0 },
    age: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
    type: {
      type: DataTypes.ENUM('garden_plant', 'buy_home_plant'),
      defaultValue: 'garden_plant',
      comment: 'garden_plant: Cây trồng tại vườn, buy_home_plant: Cây mua về'
    },
    user_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
    require_terms_consent: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      comment: 'Yêu cầu người mua đồng ý các điều khoản trước khi mua'
    },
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
    category_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true },
    garden_id: {
      type: DataTypes.BIGINT.UNSIGNED,
      allowNull: true,
      comment: 'ID vườn chứa cây này'
    },
    bed_id: {
      type: DataTypes.BIGINT.UNSIGNED,
      allowNull: true,
      comment: 'ID luống/bệ chứa cây này'
    },
    cell_id: {
      type: DataTypes.BIGINT.UNSIGNED,
      allowNull: true,
    },
    status: {
      type: DataTypes.STRING(50),
      allowNull: true,
      comment: 'Plant status (string, flexible)'
    },
    approval_status: {
      type: DataTypes.ENUM('pending', 'approved', 'rejected'),
      defaultValue: 'approved',
      comment: 'Trạng thái admin duyệt sản phẩm do người dùng/nhà cung cấp đăng'
    },
    approved_by: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true },
    approved_at: { type: DataTypes.DATE, allowNull: true },
    rejected_by: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true },
    rejected_at: { type: DataTypes.DATE, allowNull: true },
    rejection_reason: { type: DataTypes.TEXT, allowNull: true },
    birth_date: { type: DataTypes.DATE, allowNull: true, comment: 'Ngày sinh của cây' },
    camera_url: { type: DataTypes.STRING(255), allowNull: true, comment: 'Link camera theo dõi cây' },
    camera_username: { type: DataTypes.STRING(100), allowNull: true, comment: 'Username camera' },
    camera_password: { type: DataTypes.STRING(100), allowNull: true, comment: 'Password camera' },
    commission_percent: {
      type: DataTypes.DECIMAL(5, 2),
      defaultValue: 0,
      comment: 'Phần trăm hoa hồng cho sản phẩm này (0-100)'
    },
    is_active: { type: DataTypes.BOOLEAN, defaultValue: true },
    created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    updated_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    is_locked: { type: DataTypes.BOOLEAN, defaultValue: false, comment: 'Khóa không cho phép chuyển cây' },
    is_disputed: { type: DataTypes.BOOLEAN, defaultValue: false, comment: 'Cây đang tranh chấp — không cho giao dịch trên sàn khớp lệnh' },
    view_count: { type: DataTypes.INTEGER, defaultValue: 0, comment: 'Số lượt xem (marketplace badge)' },
    favorite_count: { type: DataTypes.INTEGER, defaultValue: 0, comment: 'Số lượt yêu thích (marketplace badge)' },
  },
  {
    tableName: "products",
    underscored: true,
    timestamps: false,
  }
);
