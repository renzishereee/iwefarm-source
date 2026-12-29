import { DataTypes } from "sequelize";
import { sequelize } from "../config/database.js";

export const Wallet = sequelize.define(
  "Wallet",
  {
    id: {
      type: DataTypes.BIGINT.UNSIGNED,
      primaryKey: true,
      autoIncrement: true,
    },
    user_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true },
    balance: { type: DataTypes.DECIMAL(18, 2), defaultValue: 0 },
    type: { 
      type: DataTypes.ENUM('user', 'master', 'admin', 'branch'),
      defaultValue: 'user',
      comment: 'Loại ví: user (người dùng), master (ví tổng hoa hồng), admin (quản lý), branch (chi nhánh)'
    },
    created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    updated_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  },
  {
    tableName: "wallets",
    underscored: true,
    timestamps: false,
  }
);
