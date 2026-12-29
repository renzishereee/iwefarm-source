import { DataTypes } from "sequelize";
import { sequelize } from "../config/database.js";

export const ProductTransfer = sequelize.define(
  "ProductTransfer",
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    product_id: {
      type: DataTypes.BIGINT.UNSIGNED,
      allowNull: false,
    },
    from_user_id: {
      type: DataTypes.BIGINT.UNSIGNED,
      allowNull: false,
    },
    to_user_id: {
      type: DataTypes.BIGINT.UNSIGNED,
      allowNull: false,
    },
    transferred_at: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    tableName: "product_transfers",
    timestamps: false,
  }
);
