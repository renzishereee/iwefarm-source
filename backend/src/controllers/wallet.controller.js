
import { Wallet, Transaction, User, Setting } from "../models/index.js";
import { checkValidateUser } from "../helpers/checkValidateUser.js";
import { Op, fn, col, where } from "sequelize";
import NotificationServiceInstance from "../services/NotificationService.js";
import {NotificationService} from "../services/NotificationService.js";
import { sendAndPersistToUser } from "../helpers/notificationHelper.js";
import ExcelJS from 'exceljs';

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

const parsePagination = (query, defaultLimit = 10) => {
  const page = parsePositiveInt(query.page) ?? 1;
  const limit = Math.min(parsePositiveInt(query.limit) ?? defaultLimit, 100);
  return { page, limit, offset: (page - 1) * limit };
};

export const getWalletTransactionHistory = async (req, res) => {
  try {
    const walletId = parsePositiveInt(req.query.wallet_id);
    if (!walletId) {
      return res.status(400).json({ success: false, message: "wallet_id không hợp lệ" });
    }

    const elevatedRoles = ["admin", "manager", "staff"];
    const wallet = await Wallet.findByPk(walletId, { attributes: ["id", "user_id"] });
    if (!wallet) {
      return res.status(404).json({ success: false, message: "Không tìm thấy ví" });
    }
    if (!elevatedRoles.includes(req.user?.role) && Number(wallet.user_id) !== Number(req.user?.id)) {
      return res.status(403).json({ success: false, message: "Bạn không có quyền xem ví này" });
    }

    const { page, limit, offset } = parsePagination(req.query, 20);

    const { count, rows } = await Transaction.findAndCountAll({
      where: { wallet_id: walletId },
      order: [["created_at", "DESC"]],
      limit,
      offset
    });
    res.json({
      success: true,
      data: {
        transactions: rows,
        pagination: {
          currentPage: page,
          totalPages: Math.ceil(count / limit),
          totalItems: count,
          itemsPerPage: limit
        }
      }
    });
  } catch (error) {
    console.error("Get wallet transaction history error:", error);
    res.status(500).json({ success: false, message: "Lỗi server khi lấy lịch sử giao dịch ví" });
  }
};
export const getWallets = async (req, res) => {
  try {
    const { user_id, type, search } = req.query;
    const { page, limit, offset } = parsePagination(req.query, 10);
    const userId = user_id ? parsePositiveInt(user_id) : null;

    if (user_id && !userId) {
      return res.status(400).json({ success: false, message: "user_id không hợp lệ" });
    }

    const elevatedRoles = ["admin", "manager", "staff"];
    const canViewAll = elevatedRoles.includes(req.user?.role);
    if (user_id && !canViewAll && Number(userId) !== Number(req.user?.id)) {
      return res.status(403).json({ success: false, message: "Bạn không có quyền xem ví của người khác" });
    }

    const effectiveUserId = userId || (!canViewAll ? Number(req.user?.id) : null);

    const whereClause = {};

    if (effectiveUserId) {
      whereClause.user_id = effectiveUserId;
    }
    else {
      whereClause.user_id = { [Op.ne]: null };
    }

    if (type)
      whereClause.type = type;

    const includeConfig = {
      model: User,
      attributes: ['id', 'full_name', 'email', 'phone'],
      required: false
    };

    if (search && search.trim()) {
      includeConfig.where = {
        [Op.or]: [
          { full_name: { [Op.like]: `%${search.trim()}%` } },
          { phone: { [Op.like]: `%${search.trim()}%` } },
          { email: { [Op.like]: `%${search.trim()}%` } }
        ]
      };
      includeConfig.required = true;
    }

    const defautAdmin = await User.findOne({
      where: { email: 'admin@samngoclinh.com' },
      attributes: ['id']
    });
    if (defautAdmin && !effectiveUserId) {
      whereClause.user_id = { [Op.ne]: defautAdmin.id };
    }

    const { count, rows } = await Wallet.findAndCountAll({
      where: whereClause,
      include: [includeConfig],
      limit,
      offset,
      order: [["created_at", "DESC"]],
      distinct: true,
      subQuery: false
    });

    console.log('Found wallets:', rows.length, 'Total count:', count);

    const walletsWithUser = rows.map((wallet) => {
      const walletData = wallet.toJSON();
      return {
        id: walletData.id,
        user_id: walletData.user_id,
        balance: walletData.balance,
        type: walletData.type,
        created_at: walletData.created_at,
        updated_at: walletData.updated_at,
        full_name: walletData.User?.full_name || null,
        email: walletData.User?.email || null,
        phone: walletData.User?.phone || null
      };
    });

    res.json({
      success: true,
      data: {
        wallets: walletsWithUser,
        pagination: {
          currentPage: page,
          totalPages: Math.ceil(count / limit),
          totalItems: count,
          itemsPerPage: limit,
        },
      },
    });
  } catch (error) {
    console.error("Get wallets error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi lấy danh sách ví",
      error: 'Internal server error'
    });
  }
};

export const getWalletById = async (req, res) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: "id ví không hợp lệ" });
    }
    
    const wallet = await Wallet.findByPk(id, {
    });

    if (!wallet) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy ví",
      });
    }

    const elevatedRoles = ["admin", "manager", "staff"];
    const canViewAll = elevatedRoles.includes(req.user?.role);
    if (!canViewAll && Number(wallet.user_id) !== Number(req.user?.id)) {
      return res.status(403).json({
        success: false,
        message: "Bạn không có quyền xem ví này",
      });
    }

    res.json({
      success: true,
      data: wallet,
    });
  } catch (error) {
    console.error("Get wallet by ID error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi lấy thông tin ví",
    });
  }
};

export const getWalletByUser = async (req, res) => {
  try {
  
    const id = req.user.id;    
    const wallet = await Wallet.findOne({ where: { user_id: id } }, {
   
    });

    if (!wallet) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy ví",
      });
    }

    res.json({
      success: true,
      data: wallet,
    });
  } catch (error) {
    console.error("Get wallet by ID error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi lấy thông tin ví",
    });
  }
};
export const createWallet = async (req, res) => {
  try {
    const { user_id, balance, currency = 'VND' } = req.body;
    const userId = parsePositiveInt(user_id);
    const initialBalance = balance === undefined || balance === null || balance === ''
      ? 0
      : parseNonNegativeNumber(balance);

    if (userId === null) {
      return res.status(400).json({
        success: false,
        message: "ID người dùng không hợp lệ",
      });
    }

    if (initialBalance === null) {
      return res.status(400).json({
        success: false,
        message: "Số dư ví không hợp lệ",
      });
    }

    const walletData = {
      user_id: userId,
      balance: initialBalance,
      currency
    };

    const wallet = await Wallet.create(walletData);

    res.status(201).json({
      success: true,
      message: "Tạo ví thành công",
      data: wallet,
    });
  } catch (error) {
    console.error("Create wallet error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi tạo ví",
    });
  }
};

export const updateWallet = async (req, res) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: "id ví không hợp lệ" });
    }

    const { balance, currency } = req.body;

    const wallet = await Wallet.findByPk(id);
    if (!wallet) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy ví",
      });
    }

    const updateData = {};
    if (balance !== undefined) {
      const parsedBalance = parseNonNegativeNumber(balance);
      if (parsedBalance === null) {
        return res.status(400).json({
          success: false,
          message: "Số dư ví không hợp lệ",
        });
      }
      updateData.balance = parsedBalance;
    }
    if (currency !== undefined) updateData.currency = currency;

    await wallet.update(updateData);

    res.json({
      success: true,
      message: "Cập nhật ví thành công",
      data: wallet,
    });
  } catch (error) {
    console.error("Update wallet error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi cập nhật ví",
    });
  }
};

export const deleteWallet = async (req, res) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: "id ví không hợp lệ" });
    }

    const wallet = await Wallet.findByPk(id);
    if (!wallet) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy ví",
      });
    }

    await wallet.destroy();

    res.json({
      success: true,
      message: "Xóa ví thành công",
    });
  } catch (error) {
    console.error("Delete wallet error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi xóa ví",
    });
  }
};

export const requestTopup = async (req, res) => {
  try {
    const userId = req.user.id;
    const { amount } = req.body;
    const topupAmount = parsePositiveNumber(amount);
    if (topupAmount === null) {
      return res.status(400).json({
        success: false,
        message: "Số tiền nạp không hợp lệ"
      });
    }

    const wallet = await Wallet.findOne({ where: { user_id: userId } });
    if (!wallet) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy ví của người dùng"
      });
    }

    const [bankCodeSetting, bankAccountSetting, bankAccountNameSetting] = await Promise.all([
      Setting.findOne({ where: { key: 'bank_code' } }),
      Setting.findOne({ where: { key: 'bank_account' } }),
      Setting.findOne({ where: { key: 'bank_account_name' } })
    ]);
    if (!bankCodeSetting || !bankAccountSetting || !bankAccountNameSetting) {
      return res.status(500).json({
        success: false,
        message: "Thiếu thông tin ngân hàng trong Setting."
      });
    }
    const bank_code = bankCodeSetting.value;
    const bank_account = bankAccountSetting.value;
    const bank_account_name = bankAccountNameSetting.value;

    const description = `TOPUP:${userId}`;
    const vietqrLink = `https://img.vietqr.io/image/${bank_code}-${bank_account}-compact2.jpg?amount=${topupAmount}&addInfo=${encodeURIComponent(description)}&accountName=${encodeURIComponent(bank_account_name)}`;

    const transaction = await Transaction.create({
      wallet_id: wallet.id,
      user_id: userId,
      type: "topup",
      fluctuation_type: "increase",
      amount: topupAmount,
      balance_after: wallet.balance,
      created_at: new Date(),
      updated_at: new Date(),
      status: "pending",
      note:"Yêu cầu nạp tiền",
      payment_qr_code: vietqrLink
    });

    res.status(201).json({
      success: true,
      message: "Yêu cầu nạp tiền đã được ghi nhận, vui lòng chuyển khoản theo hướng dẫn.",
      data: {
        transaction,
        vietqrLink,
        bank_code,
        bank_account,
        bank_account_name,
        amount: topupAmount,
        description
      }
    });
  } catch (error) {
    console.error("Request topup error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi yêu cầu nạp tiền"
    });
  }
};

export const transferPoints = async (req, res) => {
  try {
    const fromUserId = req.user.id;
    const { to_user_id, amount, description } = req.body;
    const toUserId = parsePositiveInt(to_user_id);
    const transferAmount = parsePositiveNumber(amount);
    if (toUserId === null || transferAmount === null) {
      return res.status(400).json({ success: false, message: "Thông tin chuyển điểm không hợp lệ." });
    }
    if (toUserId === fromUserId) {
      return res.status(400).json({ success: false, message: "Không thể chuyển điểm cho chính mình." });
    }
    
    const transferMoneySettings = await Setting.findOne({ where: { key: 'transfer_money' } });
    if (!transferMoneySettings || transferMoneySettings.value !== 'true') {
      return res.status(403).json({ success: false, message: "Tính năng chuyển tiền hiện không được bật." });
    }
    
    try {
      await checkValidateUser(fromUserId);
      await checkValidateUser(toUserId);
    } catch (e) {
      return res.status(400).json({ success: false, message: e.message });
    }
    const fromWallet = await Wallet.findOne({ where: { user_id: fromUserId } });
    const toWallet = await Wallet.findOne({ where: { user_id: toUserId } });
    
    if (!fromWallet || !toWallet) {
      return res.status(404).json({ success: false, message: "Không tìm thấy ví người gửi hoặc người nhận." });
    }
    if (Number(fromWallet.balance) < transferAmount) {
      return res.status(400).json({ success: false, message: "Số dư không đủ để chuyển." });
    }
    let fromTransaction = null;
    let toTransaction = null;
    
    await fromWallet.sequelize.transaction(async (t) => {
      const lockedFrom = await Wallet.findOne({
        where: { id: fromWallet.id },
        lock: t.LOCK.UPDATE,
        transaction: t,
      });
      if (!lockedFrom || Number(lockedFrom.balance) < transferAmount) {
        const err = new Error('INSUFFICIENT_BALANCE');
        err.code = 'INSUFFICIENT_BALANCE';
        throw err;
      }
      await fromWallet.decrement('balance', { by: transferAmount, transaction: t });

      await Wallet.increment('balance', {
        by: transferAmount,
        where: { id: toWallet.id },
        transaction: t
      });

      await fromWallet.reload({ transaction: t });
      
      fromTransaction = await Transaction.create({
        wallet_id: fromWallet.id,
        user_id: fromUserId,
        type: "transfer_out",
        fluctuation_type: "decrease",
        amount: Math.abs(transferAmount),
        balance_after: fromWallet.balance,
        status: "completed",
        note: description ? `Chuyển điểm: ${description}` : "Chuyển điểm",
        created_at: new Date(),
        updated_at: new Date()
      }, { transaction: t });
      const toWalletFresh = await Wallet.findOne({
        where: { id: toWallet.id },
        transaction: t,
        lock: t.LOCK.UPDATE
      });
      toTransaction = await Transaction.create({
        wallet_id: toWallet.id,
        user_id: toUserId,
        type: "transfer_in",
        fluctuation_type: "increase",
        amount: Math.abs(transferAmount),
        balance_after: toWalletFresh.balance,
        status: "completed",
        note: description ? `Nhận điểm: ${description}` : "Nhận điểm",
        created_at: new Date(),
        updated_at: new Date(),
      }, { transaction: t });
    });
    
    try {
      const [fromUser, toUser] = await Promise.all([
        User.findByPk(fromUserId, { attributes: ["id", "full_name"] }),
        User.findByPk(toUserId, { attributes: ["id", "full_name"] })
      ]);
      const formattedAmount = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(transferAmount);

      const sentTpl = NotificationService.createNotificationTemplate('TRANSFER_SENT', {
        amount: formattedAmount,
        fromUserName: fromUser?.full_name || '',
        toUserId,
        toUserName: toUser?.full_name || '',
        transactionId: fromTransaction?.id,
        message: description || null
      });
      const receivedTpl = NotificationService.createNotificationTemplate('TRANSFER_RECEIVED', {
        amount: formattedAmount,
        fromUserId: fromUserId,
        fromUserName: fromUser?.full_name || '',
        toUserName: toUser?.full_name || '',
        transactionId: toTransaction?.id,
        message: description || null
      });

      sendAndPersistToUser(fromUserId, sentTpl).catch(e => console.error('Notify sender error:', e));
      sendAndPersistToUser(toUserId, receivedTpl).catch(e => console.error('Notify recipient error:', e));
    } catch (notifyErr) {
      console.error('Transfer notification error:', notifyErr);
    }
    return res.status(200).json({ success: true, message: "Chuyển điểm thành công.", data: { fromTransaction, toTransaction } });
  } catch (error) {
    if (error?.code === 'INSUFFICIENT_BALANCE') {
      return res.status(400).json({ success: false, message: "Số dư không đủ để chuyển." });
    }
    console.error("Transfer points error:", error);
    res.status(500).json({ success: false, message: "Lỗi server khi chuyển điểm." });
  }
};

export const getSystemWalletSummary = async (req, res) => {
  try {
    const userWalletsResult = await Wallet.findOne({
      where: { type: { [Op.in]: ['user', 'branch', 'admin'] } },
      attributes: [[fn('SUM', col('balance')), 'total_user_balance']],
      raw: true
    });

    const totalUserBalance = userWalletsResult?.total_user_balance || 0;

    const masterWallet = await Wallet.findOne({
      where: { type: 'master' },
      attributes: ['id', 'balance', 'created_at', 'updated_at'],
      raw: true
    });

    const masterBalance = masterWallet?.balance || 0;

    const systemTotalBalance = Number(totalUserBalance) + Number(masterBalance);

    const userWalletCount = await Wallet.count({
      where: { type: { [Op.in]: ['user', 'branch', 'admin'] } }
    });

    res.status(200).json({
      success: true,
      data: {
        summary: {
          totalUserBalance: Number(totalUserBalance),
          masterBalance: masterBalance,
          systemTotalBalance: systemTotalBalance,
          userWalletCount: userWalletCount,
          masterWalletId: masterWallet?.id || null
        },
        masterWallet: masterWallet,
        timestamp: new Date()
      }
    });
  } catch (error) {
    console.error('Error getting system wallet summary:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi server khi lấy tổng tiền hệ thống',
      error: 'Internal server error'
    });
  }
};

export const exportWalletHistoryToExcel = async (req, res) => {
  try {
    const wallet_id = parsePositiveInt(req.params.wallet_id);

    if (!wallet_id) {
      return res.status(400).json({
        success: false,
        message: "wallet_id không hợp lệ"
      });
    }

    {
      const elevatedRoles = ["admin", "manager", "staff"];
      const ownerWallet = await Wallet.findByPk(wallet_id, { attributes: ["id", "user_id"] });
      if (!ownerWallet) {
        return res.status(404).json({ success: false, message: "Không tìm thấy ví" });
      }
      if (!elevatedRoles.includes(req.user?.role) && Number(ownerWallet.user_id) !== Number(req.user?.id)) {
        return res.status(403).json({ success: false, message: "Bạn không có quyền xuất ví này" });
      }
    }

    const transactionTypeMap = {
      'topup': 'Nạp tiền',
      'purchase': 'Mua hàng',
      'transfer_out': 'Chuyển tiền đi',
      'transfer_in': 'Chuyển tiền đến',
      'refund': 'Hoàn tiền',
      'commission': 'Khuyến mãi',
      'fee': 'Phí'
    };

    const fluctuationTypeMap = {
      'increase': 'Tăng (+)',
      'decrease': 'Giảm (-)'
    };

    const wallet = await Wallet.findOne({
      where: { id: wallet_id },
      include: [
        {
          model: User,
          attributes: ['id', 'full_name', 'email', 'phone']
        }
      ]
    });

    if (!wallet) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy ví"
      });
    }

    const transactions = await Transaction.findAll({
      where: { wallet_id },
      order: [["created_at", "DESC"]]
    });

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Lịch sử ví');

    worksheet.mergeCells('A1:H1');
    worksheet.getCell('A1').value = `LỊCH SỬ VÍ - ${wallet.User?.full_name || 'Master Wallet'}`;
    worksheet.getCell('A1').font = { bold: true, size: 14 };
    worksheet.getCell('A1').alignment = { horizontal: 'center', vertical: 'center' };
    worksheet.getRow(1).height = 25;

    worksheet.getCell('A2').value = `Mã ví: ${wallet.id}`;
    worksheet.getCell('A3').value = `Người dùng: ${wallet.User?.full_name || 'N/A'}`;
    worksheet.getCell('A4').value = `Email: ${wallet.User?.email || 'N/A'}`;
    worksheet.getCell('A5').value = `Số điện thoại: ${wallet.User?.phone || 'N/A'}`;
    worksheet.getCell('A6').value = `Số dư hiện tại: ${wallet.balance.toLocaleString('vi-VN')} VND`;
    worksheet.getCell('A6').font = { bold: true };

    const headerRow = worksheet.getRow(8);
    headerRow.values = [
      'STT',
      'Loại giao dịch',
      'Số tiền',
      'Loại biến động',
      'Số dư sau giao dịch',
      'Mô tả',
      'Ghi chú',
      'Ngày tạo'
    ];

    headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    headerRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF4472C4' } };
    headerRow.alignment = { horizontal: 'center', vertical: 'center', wrapText: true };
    headerRow.getCell(1).border = { top: { style: 'thin' }, bottom: { style: 'thin' }, left: { style: 'thin' }, right: { style: 'thin' } };

    transactions.forEach((transaction, index) => {
      const row = worksheet.getRow(9 + index);
      row.values = [
        index + 1,
        transactionTypeMap[transaction.type] || transaction.type || 'N/A',
        transaction.amount?.toLocaleString('vi-VN') || 0,
        fluctuationTypeMap[transaction.fluctuation_type] || transaction.fluctuation_type || 'N/A',
        transaction.balance_after?.toLocaleString('vi-VN') || 0,
        transaction.description || '',
        transaction.note || '',
        transaction.created_at ? new Date(transaction.created_at).toLocaleString('vi-VN') : 'N/A'
      ];

      row.eachCell((cell, colNumber) => {
        cell.border = {
          top: { style: 'thin' },
          bottom: { style: 'thin' },
          left: { style: 'thin' },
          right: { style: 'thin' }
        };

        if (colNumber === 2 || colNumber === 4 || colNumber === 5) {
          cell.alignment = { horizontal: 'right' };
        } else {
          cell.alignment = { horizontal: 'left', wrapText: true };
        }

        if (colNumber === 3 || colNumber === 5) {
          cell.numFmt = '#,##0;-#,##0';
        }
      });
    });

    worksheet.columns = [
      { width: 6 },
      { width: 18 },
      { width: 15 },
      { width: 15 },
      { width: 18 },
      { width: 25 },
      { width: 15 },
      { width: 20 }
    ];

    const summaryRow = worksheet.getRow(9 + transactions.length + 2);
    summaryRow.getCell(1).value = 'TỔNG CỘNG';
    summaryRow.getCell(1).font = { bold: true };
    
    const totalAmount = transactions.reduce((sum, t) => sum + (Number(t.amount) || 0), 0);
    summaryRow.getCell(3).value = totalAmount;
    summaryRow.getCell(3).font = { bold: true };
    summaryRow.getCell(3).numFmt = '#,##0;-#,##0';

    const timestamp = new Date().toLocaleString('vi-VN').replace(/[/:]/g, '-');
    const fileName = `lich-su-vi-${wallet_id}-${timestamp}.xlsx`;

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);

    await workbook.xlsx.write(res);
    res.end();

    console.log(`✅ [Export Wallet History] Wallet ID: ${wallet_id}, File: ${fileName}, Transactions: ${transactions.length}`);
  } catch (error) {
    console.error('Error exporting wallet history to Excel:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi server khi xuất lịch sử ví',
      error: 'Internal server error'
    });
  }
};
