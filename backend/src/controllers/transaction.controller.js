import { Transaction, Wallet ,User, Notification} from "../models/index.js";
import { Op } from "sequelize";
import { sequelize } from "../config/database.js";
import {NotificationService} from '../services/NotificationService.js';
import { sendAndPersistToUser } from '../helpers/notificationHelper.js';

const sendTransactionNotification = async (transaction, user) => {
  try {
    let notificationTemplate = null;
    
    switch (transaction.type) {
      case 'topup':
        notificationTemplate = NotificationService.createNotificationTemplate('WALLET_DEPOSIT', {
          amount: transaction.amount,
          transactionId: transaction.id
        });
        break;
      case 'commission':
        notificationTemplate = NotificationService.createNotificationTemplate('COMMISSION_RECEIVED', {
          amount: transaction.amount,
          orderId: transaction.order_id || '',
          orderNo: transaction.order_no || 'Không xác định'
        });
        break;
    }

    if (notificationTemplate) {
      await sendAndPersistToUser(user.id, notificationTemplate);
    }
  } catch (error) {
    console.error('Send transaction notification error:', error);
  }
};

const parseOptionalJsonField = (value, fieldName) => {
  if (value === undefined || value === null || value === '') return null;
  if (typeof value === 'object') return value;
  if (typeof value !== 'string') return value;

  try {
    return JSON.parse(value);
  } catch {
    const error = new Error(`${fieldName} không đúng định dạng JSON`);
    error.statusCode = 400;
    throw error;
  }
};

const parsePositiveNumber = (value) => {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? number : null;
};

const parseNonNegativeNumber = (value) => {
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? number : null;
};

const parsePositiveInt = (value) => {
  const number = Number(value);
  return Number.isInteger(number) && number > 0 ? number : null;
};

const parseDateOnly = (value) => {
  if (!value) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value))) return null;
  const [year, month, day] = String(value).split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }
  return String(value);
};

const applyCreatedDateRange = (whereClause, { startDate, endDate }) => {
  const createdAt = {};
  const parsedStartDate = parseDateOnly(startDate);
  const parsedEndDate = parseDateOnly(endDate);

  if (startDate && !parsedStartDate) {
    const error = new Error('startDate không hợp lệ');
    error.statusCode = 400;
    throw error;
  }
  if (endDate && !parsedEndDate) {
    const error = new Error('endDate không hợp lệ');
    error.statusCode = 400;
    throw error;
  }

  if (parsedStartDate) createdAt[Op.gte] = `${parsedStartDate} 00:00:00`;
  if (parsedEndDate) createdAt[Op.lte] = `${parsedEndDate} 23:59:59`;
  if (Object.keys(createdAt).length > 0) whereClause.created_at = createdAt;
};

export const getMyTransactions = async (req, res) => {
  try {
    const { page = 1, limit = 10, type, startDate, endDate } = req.query;
    const parsedPage = parsePositiveInt(page) || 1;
    const parsedLimit = Math.min(parsePositiveInt(limit) || 10, 100);
    const offset = (parsedPage - 1) * parsedLimit;
    const whereClause = { user_id: req.user.id };
    if (type) whereClause.type = type;
    applyCreatedDateRange(whereClause, { startDate, endDate });
    const { count, rows } = await Transaction.findAndCountAll({
      where: whereClause,
      limit: parsedLimit,
      offset,
      order: [["id", "DESC"]],
    });
    res.json({
      success: true,
      data: {
        transactions: rows,
        pagination: {
          currentPage: parsedPage,
          totalPages: Math.ceil(count / parsedLimit),
          totalItems: count,
          itemsPerPage: parsedLimit,
        },
      },
    });
  } catch (error) {
    console.error("Get my transactions error:", error);
    res.status(error.statusCode || 500).json({ success: false, message: error.statusCode ? error.message : "Lỗi server khi lấy giao dịch của bạn" });
  }
};
export const getTransactions = async (req, res) => {
  try {
    const { page = 1, limit = 10, type, user_id, wallet_id } = req.query;
    const parsedPage = parsePositiveInt(page) || 1;
    const parsedLimit = Math.min(parsePositiveInt(limit) || 10, 100);
    const offset = (parsedPage - 1) * parsedLimit;

    const whereClause = {};
    const elevatedRoles = ["admin", "manager", "staff"];
    const canViewAll = elevatedRoles.includes(req.user?.role);

    if (type) {
      whereClause.type = type;
    }

    if (user_id) {
      const parsedUserId = parsePositiveInt(user_id);
      if (parsedUserId === null) {
        return res.status(400).json({ success: false, message: "user_id không hợp lệ" });
      }
      if (!canViewAll && Number(parsedUserId) !== Number(req.user?.id)) {
        return res.status(403).json({ success: false, message: "Bạn không có quyền xem giao dịch của người khác" });
      }
      whereClause.user_id = parsedUserId;
    }

    if (wallet_id) {
      const parsedWalletId = parsePositiveInt(wallet_id);
      if (parsedWalletId === null) {
        return res.status(400).json({ success: false, message: "wallet_id không hợp lệ" });
      }
      whereClause.wallet_id = parsedWalletId;
    }

    if (!canViewAll) {
      whereClause.user_id = Number(req.user?.id);
    }

    const { count, rows } = await Transaction.findAndCountAll({
      where: whereClause,
      limit: parsedLimit,
      offset,
      order: [["created_at", "DESC"]],
    });

    const transactionsWithUser = await Promise.all(rows.map(async (tx) => {
      let full_name = null;
      if (tx.user_id) {
        const user = await User.findByPk(tx.user_id, { attributes: ["full_name"] });
        full_name = user ? user.full_name : null;
      }
      return {
        ...tx.toJSON(),
        full_name,
      };
    }));

    res.json({
      success: true,
      data: {
        transactions: transactionsWithUser,
        pagination: {
          currentPage: parsedPage,
          totalPages: Math.ceil(count / parsedLimit),
          totalItems: count,
          itemsPerPage: parsedLimit,
        },
      },
    });
  } catch (error) {
    console.error("Get transactions error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi lấy danh sách giao dịch",
    });
  }
};

export const getTransactionById = async (req, res) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: "ID giao dịch không hợp lệ" });
    }

    const transaction = await Transaction.findByPk(id, {
    });

    if (!transaction) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy giao dịch",
      });
    }

    const elevatedRoles = ["admin", "manager", "staff"];
    if (!elevatedRoles.includes(req.user?.role) && Number(transaction.user_id) !== Number(req.user?.id)) {
      return res.status(403).json({ success: false, message: "Bạn không có quyền xem giao dịch này" });
    }

    res.json({
      success: true,
      data: transaction,
    });
  } catch (error) {
    console.error("Get transaction by ID error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi lấy thông tin giao dịch",
    });
  }
};

export const createTransaction = async (req, res) => {
  try {
    const {
      wallet_id,
      user_id,
      type,
      amount,
      balance_after,
      meta
    } = req.body;

    if (
      wallet_id === undefined ||
      user_id === undefined ||
      !type ||
      amount === undefined ||
      balance_after === undefined
    ) {
      return res.status(400).json({
        success: false,
        message: "Thông tin giao dịch không đầy đủ",
      });
    }

    const walletId = parsePositiveInt(wallet_id);
    const userId = parsePositiveInt(user_id);
    const transactionAmount = parsePositiveNumber(amount);
    const balanceAfter = parseNonNegativeNumber(balance_after);

    if (walletId === null || userId === null) {
      return res.status(400).json({
        success: false,
        message: "Thông tin ví hoặc người dùng không hợp lệ",
      });
    }

    if (transactionAmount === null || balanceAfter === null) {
      return res.status(400).json({
        success: false,
        message: "Số tiền giao dịch không hợp lệ",
      });
    }

    const transactionData = {
      wallet_id: walletId,
      user_id: userId,
      type,
      amount: transactionAmount,
      balance_after: balanceAfter,
      meta: parseOptionalJsonField(meta, 'meta')
    };

    const transaction = await Transaction.create(transactionData);

    res.status(201).json({
      success: true,
      message: "Tạo giao dịch thành công",
      data: transaction,
    });
  } catch (error) {
    console.error("Create transaction error:", error);
    res.status(error.statusCode || 500).json({
      success: false,
      message: error.statusCode ? error.message : "Lỗi server khi tạo giao dịch",
    });
  }
};

export const updateTransaction = async (req, res) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: "ID giao dịch không hợp lệ" });
    }
    const { type, amount, balance_after, meta, status, note } = req.body;

    const transaction = await Transaction.findByPk(id);
    if (!transaction) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy giao dịch",
      });
    }

    const updateData = {};
    if (type !== undefined) updateData.type = type;
    if (amount !== undefined) {
      const transactionAmount = parsePositiveNumber(amount);
      if (transactionAmount === null) {
        return res.status(400).json({
          success: false,
          message: "Số tiền giao dịch không hợp lệ",
        });
      }
      updateData.amount = transactionAmount;
    }
    if (balance_after !== undefined) {
      const balanceAfter = parseNonNegativeNumber(balance_after);
      if (balanceAfter === null) {
        return res.status(400).json({
          success: false,
          message: "Số dư sau giao dịch không hợp lệ",
        });
      }
      updateData.balance_after = balanceAfter;
    }
    if (meta !== undefined) updateData.meta = parseOptionalJsonField(meta, 'meta');
    if (note !== undefined) updateData.note = note || null;
    let shouldTopup = false;
    if (status !== undefined) {
      if (!["pending", "approved", "rejected","completed"].includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Trạng thái không hợp lệ",
        });
      }
      if (
        (status === "approved" || status === "completed") &&
        transaction.status === "pending" &&
        transaction.type === "topup"
      ) {
        shouldTopup = true;
      }
      updateData.status = status;
    }

    if (shouldTopup) {
      console.log(`Processing topup for transaction ${id}, amount: ${transaction.amount}`);
      await sequelize.transaction(async (t) => {
        const lockedTxn = await Transaction.findByPk(id, { lock: t.LOCK.UPDATE, transaction: t });
        if (!lockedTxn || lockedTxn.status !== 'pending' || lockedTxn.type !== 'topup') {
          const err = new Error('TOPUP_ALREADY_PROCESSED');
          err.code = 'TOPUP_ALREADY_PROCESSED';
          throw err;
        }
        const wallet = await Wallet.findByPk(lockedTxn.wallet_id, { lock: t.LOCK.UPDATE, transaction: t });
        if (!wallet) {
          const err = new Error('WALLET_NOT_FOUND');
          err.code = 'WALLET_NOT_FOUND';
          throw err;
        }
        await wallet.increment('balance', { by: lockedTxn.amount, transaction: t });
        await wallet.reload({ transaction: t });
        await lockedTxn.update({ ...updateData, balance_after: wallet.balance }, { transaction: t });
        console.log(`Wallet ${wallet.id} credited topup ${lockedTxn.amount} -> balance ${wallet.balance}`);
      });
      await transaction.reload();

      const user = await User.findByPk(transaction.user_id);
      if (user) {
        sendTransactionNotification(transaction, user).catch(err => {
          console.error('Failed to send transaction notification:', err);
        });
      }
    } else {
      await transaction.update(updateData);
    }

    if (status === 'approved' && transaction.type === 'commission') {
      const user = await User.findByPk(transaction.user_id);
      if (user) {
        sendTransactionNotification(transaction, user).catch(err => {
          console.error('Failed to send commission notification:', err);
        });
      }
    }

    res.json({
      success: true,
      message: "Cập nhật giao dịch thành công",
      data: transaction,
    });
  } catch (error) {
    if (error?.code === 'TOPUP_ALREADY_PROCESSED') {
      return res.status(409).json({ success: false, message: "Giao dịch nạp tiền đã được duyệt trước đó." });
    }
    if (error?.code === 'WALLET_NOT_FOUND') {
      return res.status(404).json({ success: false, message: "Không tìm thấy ví của giao dịch." });
    }
    console.error("Update transaction error:", error);
    res.status(error.statusCode || 500).json({
      success: false,
      message: error.statusCode ? error.message : "Lỗi server khi cập nhật giao dịch",
    });
  }
};

export const deleteTransaction = async (req, res) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: "ID giao dịch không hợp lệ" });
    }

    const transaction = await Transaction.findByPk(id);
    if (!transaction) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy giao dịch",
      });
    }

    await transaction.destroy();

    res.json({
      success: true,
      message: "Xóa giao dịch thành công",
    });
  } catch (error) {
    console.error("Delete transaction error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi xóa giao dịch",
    });
  }
};
