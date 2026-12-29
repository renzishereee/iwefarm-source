import { DataTypes } from "sequelize";
import { sequelize } from "../config/database.js";

export const MasterWalletLog = sequelize.define(
  "MasterWalletLog",
  {
    id: {
      type: DataTypes.BIGINT.UNSIGNED,
      primaryKey: true,
      autoIncrement: true,
    },
    wallet_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
    transaction_type: { 
      type: DataTypes.ENUM('commission_distribute', 'manual_deposit', 'manual_withdraw', 'refund', 'adjustment'),
      allowNull: false,
      comment: 'Loại giao dịch: commission_distribute (chia hoa hồng), manual_deposit (nạp tiền), manual_withdraw (rút tiền), refund (hoàn tiền), adjustment (điều chỉnh)'
    },
    amount: { type: DataTypes.DECIMAL(18, 2), allowNull: false },
    balance_before: { type: DataTypes.DECIMAL(18, 2), allowNull: false, defaultValue: 0 },
    balance_after: { type: DataTypes.DECIMAL(18, 2), allowNull: false, defaultValue: 0 },
    reason: { type: DataTypes.STRING(255), allowNull: true, comment: 'Lý do chi tiết' },
    related_user_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true, comment: 'User liên quan (nếu có)' },
    related_order_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true, comment: 'Order liên quan (nếu có)' },
    related_commission_log_ids: { type: DataTypes.JSON, allowNull: true, comment: 'Mảng ID của CommissionLog liên quan' },
    created_by: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true, comment: 'Admin/user thực hiện giao dịch' },
    notes: { type: DataTypes.TEXT, allowNull: true, comment: 'Ghi chú thêm' },
    created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    updated_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  },
  {
    tableName: "master_wallet_logs",
    underscored: true,
    timestamps: false,
  }
);
