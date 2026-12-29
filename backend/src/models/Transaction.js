import { DataTypes } from "sequelize";
import { sequelize } from "../config/database.js";


export const Transaction = sequelize.define(
  "Transaction",
  {
    id: {
      type: DataTypes.BIGINT.UNSIGNED,
      primaryKey: true,
      autoIncrement: true,
    },
    wallet_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
    user_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
    type: {
      type: DataTypes.ENUM(
        "topup",
        "purchase",
        "transfer_out",
        "transfer_in",
        "refund",
        "commission",
        "fee"
      ),
      allowNull: false,
      comment:
        "topup(nạp tiền), purchase(mua hàng), transfer_out(chuyển tiền đi), transfer_in(chuyển tiền đến), refund(hoàn tiền), commission(hoa hồng), fee(phí)",
    },
    fluctuation_type: {
      type: DataTypes.ENUM('increase', 'decrease'),
      defaultValue: 'increase',
      comment: 'increase: tăng, decrease: giảm'
    },
    amount: { type: DataTypes.DECIMAL(18, 2), allowNull: false },
    balance_after: { type: DataTypes.DECIMAL(18, 2), allowNull: false },
    status: {
      type: DataTypes.ENUM('pending', 'approved', 'rejected','completed'),
      defaultValue: 'pending',
      allowNull: false,
      comment: 'pending: chờ duyệt, approved: đã duyệt, rejected: từ chối, completed: đã hoàn thành'
    },
    note: { type: DataTypes.STRING(255), allowNull: true },
    note_en: { type: DataTypes.STRING(255), allowNull: true, comment: 'Ghi chú tiếng Anh (i18n); rỗng -> fallback về note' },
    created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    updated_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  },
  {
    tableName: "transactions",
    underscored: true,
    timestamps: false,
  }
);
