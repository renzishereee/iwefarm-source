import { DataTypes } from "sequelize";
import { sequelize } from "../config/database.js";

export const BranchProcessedProduct = sequelize.define(
  "BranchProcessedProduct",
  {
    id: {
      type: DataTypes.BIGINT.UNSIGNED,
      primaryKey: true,
      autoIncrement: true,
    },
    branch_id: {
      type: DataTypes.BIGINT.UNSIGNED,
      allowNull: false,
      comment: "ID của chi nhánh",
    },
    processed_ginseng_product_id: {
      type: DataTypes.BIGINT.UNSIGNED,
      allowNull: false,
      comment: "ID của sản phẩm nhân sâm đã xử lý",
    },
    price: {
      type: DataTypes.BIGINT.UNSIGNED,
      defaultValue: 0,
      comment: "Giá bán của sản phẩm tại chi nhánh này",
    },
    init_selling_price: {
      type: DataTypes.BIGINT.UNSIGNED,
      defaultValue: 0,
      comment: "Giá bán khởi điểm của sản phẩm tại chi nhánh này",
    },
    import_price: {
      type: DataTypes.BIGINT.UNSIGNED,
      defaultValue: 0,
      comment: "Giá nhập của sản phẩm tại chi nhánh này",
    },
    percent_discount: {
      type: DataTypes.DECIMAL(5, 2),
      defaultValue: 0,
      comment: "Phần trăm giảm giá (0-100) cho sản phẩm tại chi nhánh này",
    },
    stock: {
      type: DataTypes.INTEGER.UNSIGNED,
      defaultValue: 0,
      comment: "Số lượng sản phẩm trong kho tại chi nhánh này",
    },
    initial_stock: {
      type: DataTypes.INTEGER.UNSIGNED,
      defaultValue: 0,
      comment: "Số lượng ban đầu khi thêm sản phẩm vào chi nhánh",
    },
    commission_percent: {
      type: DataTypes.DECIMAL(5, 2),
      defaultValue: 0,
      comment: "Phần trăm hoa hồng (0-100) cho sản phẩm tại chi nhánh này",
    },
    is_available: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
      comment: "Sản phẩm có sẵn tại chi nhánh này không",
    },
    is_active: { type: DataTypes.BOOLEAN, defaultValue: true },

    created_at: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
    },
    updated_at: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    tableName: "branch_processed_products",
    underscored: true,
    timestamps: false,
    uniqueKeys: {
      uq_branch_product: {
        fields: ["branch_id", "processed_ginseng_product_id"],
      },
    },
  }
);
