import { Wallet, Transaction, MasterWalletLog,User} from '../models/index.js';
import { sequelize } from '../config/database.js';
import ExcelJS from 'exceljs';
import Big from 'big.js';

const parsePositiveNumber = (value) => {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? number : null;
};

const parsePositiveInt = (value, fallback = null) => {
  const number = Number(value);
  return Number.isInteger(number) && number > 0 ? number : fallback;
};

const parsePagination = (query, defaultLimit = 20) => {
  const page = parsePositiveInt(query.page, 1);
  const limit = Math.min(parsePositiveInt(query.limit, defaultLimit), 100);
  return { page, limit, offset: (page - 1) * limit };
};

export const getMasterWallet = async (req, res) => {
  try {
    const masterWallet = await Wallet.findOne({ 
      where: { type: 'master' } 
    });

    if (!masterWallet) {
      return res.status(404).json({ 
        success: false, 
        message: 'Master wallet not found' 
      });
    }

    res.status(200).json({
      success: true,
      data: {
        id: masterWallet.id,
        balance: masterWallet.balance,
        type: masterWallet.type,
        created_at: masterWallet.created_at,
        updated_at: masterWallet.updated_at
      }
    });
  } catch (error) {
    console.error('Error fetching master wallet:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error fetching master wallet',
      error: 'Internal server error' 
    });
  }
};

export const depositToMasterWallet = async (req, res) => {
  try {
    const { amount, note } = req.body;
    const parsedAmount = parsePositiveNumber(amount);

    if (parsedAmount === null) {
      return res.status(400).json({ 
        success: false, 
        message: 'Invalid amount' 
      });
    }

    let masterWallet, masterLog, balanceBefore;
    await sequelize.transaction(async (t) => {
      masterWallet = await Wallet.findOne({ where: { type: 'master' }, lock: t.LOCK.UPDATE, transaction: t });
      if (!masterWallet) {
        masterWallet = await Wallet.create({ type: 'master', balance: 0, user_id: null }, { transaction: t });
      }
      balanceBefore = masterWallet.balance;
      await masterWallet.increment('balance', { by: parsedAmount, transaction: t });
      await masterWallet.reload({ transaction: t });
      masterLog = await MasterWalletLog.create({
        wallet_id: masterWallet.id,
        transaction_type: 'manual_deposit',
        amount: parsedAmount,
        balance_before: balanceBefore,
        balance_after: masterWallet.balance,
        reason: note || 'Nạp tiền vào ví tổng',
        created_by: req.user?.id || null,
        notes: `Admin nạp tiền vào ví tổng. Số tiền: ${parsedAmount}, Ghi chú: ${note || 'N/A'}`
      }, { transaction: t });
    });

    console.log(`✅ [Deposit MasterWallet] Amount: ${parsedAmount}, BalanceBefore: ${balanceBefore}, BalanceAfter: ${masterWallet.balance}, Note: ${note}`);

    res.status(200).json({
      success: true,
      message: 'Successfully deposited to master wallet',
      data: {
        wallet: {
          id: masterWallet.id,
          balance: masterWallet.balance,
          type: masterWallet.type
        },
        masterLog: {
          id: masterLog.id,
          transaction_type: masterLog.transaction_type,
          amount: masterLog.amount,
          balance_before: masterLog.balance_before,
          balance_after: masterLog.balance_after,
          reason: masterLog.reason,
          created_at: masterLog.created_at
        }
      }
    });
  } catch (error) {
    console.error('Error depositing to master wallet:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error depositing to master wallet',
      error: 'Internal server error' 
    });
  }
};

export const withdrawFromMasterWallet = async (req, res) => {
  try {
    const { amount, note } = req.body;
    const parsedAmount = parsePositiveNumber(amount);

    if (parsedAmount === null) {
      return res.status(400).json({ 
        success: false, 
        message: 'Invalid amount' 
      });
    }

    let masterWallet, masterLog, balanceBefore;
    await sequelize.transaction(async (t) => {
      masterWallet = await Wallet.findOne({ where: { type: 'master' }, lock: t.LOCK.UPDATE, transaction: t });
      if (!masterWallet) {
        const err = new Error('MASTER_NOT_FOUND'); err.code = 'MASTER_NOT_FOUND'; throw err;
      }
      balanceBefore = parseFloat(masterWallet.balance);
      if (balanceBefore < parsedAmount) {
        const err = new Error('INSUFFICIENT'); err.code = 'INSUFFICIENT'; err.balanceBefore = balanceBefore; throw err;
      }
      await masterWallet.decrement('balance', { by: parsedAmount, transaction: t });
      await masterWallet.reload({ transaction: t });
      masterLog = await MasterWalletLog.create({
        wallet_id: masterWallet.id,
        transaction_type: 'manual_withdraw',
        amount: parsedAmount,
        balance_before: balanceBefore,
        balance_after: masterWallet.balance,
        reason: note || 'Rút tiền từ ví tổng',
        created_by: req.user?.id || null,
        notes: `Admin rút tiền từ ví tổng. Số tiền: ${parsedAmount}, Ghi chú: ${note || 'N/A'}`
      }, { transaction: t });
    });

    console.log(`✅ [Withdraw MasterWallet] Amount: ${parsedAmount}, BalanceBefore: ${balanceBefore}, BalanceAfter: ${masterWallet.balance}, Note: ${note}`);

    res.status(200).json({
      success: true,
      message: 'Successfully withdrawn from master wallet',
      data: {
        wallet: {
          id: masterWallet.id,
          balance: masterWallet.balance,
          type: masterWallet.type
        },
        masterLog: {
          id: masterLog.id,
          transaction_type: masterLog.transaction_type,
          amount: masterLog.amount,
          balance_before: masterLog.balance_before,
          balance_after: masterLog.balance_after,
          reason: masterLog.reason,
          created_at: masterLog.created_at
        }
      }
    });
  } catch (error) {
    if (error?.code === 'MASTER_NOT_FOUND') {
      return res.status(404).json({ success: false, message: 'Master wallet not found' });
    }
    if (error?.code === 'INSUFFICIENT') {
      return res.status(400).json({ success: false, message: `Số dư ví tổng không đủ. Hiện tại: ${error.balanceBefore}, yêu cầu rút: ${parsedAmount}` });
    }
    console.error('Error withdrawing from master wallet:', error);
    res.status(500).json({
      success: false,
      message: 'Error withdrawing from master wallet',
      error: 'Internal server error'
    });
  }
};

export const getMasterWalletTransactionHistory = async (req, res) => {
  try {
    const { page, limit, offset } = parsePagination(req.query);

    const masterWallet = await Wallet.findOne({ 
      where: { type: 'master' } 
    });

    if (!masterWallet) {
      return res.status(404).json({ 
        success: false, 
        message: 'Master wallet not found' 
      });
    }

    const { count, rows: transactions } = await Transaction.findAndCountAll({
      where: { wallet_id: masterWallet.id },
      order: [['created_at', 'DESC']],
      limit,
      offset: offset
    });

    const totalPages = Math.ceil(count / limit);

    res.status(200).json({
      success: true,
      data: {
        transactions: transactions,
        pagination: {
          page,
          limit,
          total: count,
          totalPages: totalPages
        }
      }
    });
  } catch (error) {
    console.error('Error fetching master wallet transactions:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error fetching master wallet transactions',
      error: 'Internal server error' 
    });
  }
};

export const getMasterWalletDetailedLogs = async (req, res) => {
  try {
    const { transaction_type } = req.query;
    const { page, limit, offset } = parsePagination(req.query);

    const masterWallet = await Wallet.findOne({ 
      where: { type: 'master' } 
    });

    if (!masterWallet) {
      return res.status(404).json({ 
        success: false, 
        message: 'Master wallet not found' 
      });
    }

    const whereClause = { wallet_id: masterWallet.id };
    if (transaction_type) {
      whereClause.transaction_type = transaction_type;
    }

    const { count, rows: logs } = await MasterWalletLog.findAndCountAll({
      where: whereClause,
      order: [['created_at', 'DESC']],
      limit,
      offset: offset,
      subQuery: false,
      raw: true
    });

    let enrichedLogs = logs;
    if (logs && logs.length > 0) {
      const userIds = [...new Set(logs.filter(log => log.related_user_id).map(log => log.related_user_id))];
      
      if (userIds.length > 0) {
        const users = await User.findAll({
          where: { id: userIds },
          attributes: ['id', 'full_name', 'email', 'phone'],
          raw: true
        });
        
        const userMap = {};
        users.forEach(user => {
          userMap[user.id] = user;
        });
        
        enrichedLogs = logs.map(log => ({
          ...log,
          relatedUser: log.related_user_id ? userMap[log.related_user_id] : null
        }));
      }
    }

    const totalPages = Math.ceil(count / limit);

    res.status(200).json({
      success: true,
      data: {
        logs: enrichedLogs,
        pagination: {
          page,
          limit,
          total: count,
          totalPages: totalPages
        }
      }
    });
  } catch (error) {
    console.error('Error fetching master wallet logs:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error fetching master wallet logs',
      error: 'Internal server error' 
    });
  }
};

export const getMasterWalletSummary = async (req, res) => {
  try {
    const masterWallet = await Wallet.findOne({ 
      where: { type: 'master' } 
    });

    if (!masterWallet) {
      return res.status(404).json({ 
        success: false, 
        message: 'Master wallet not found' 
      });
    }

    const logsByType = await MasterWalletLog.findAll({
      where: { wallet_id: masterWallet.id },
      attributes: ['transaction_type', [sequelize.fn('SUM', sequelize.col('amount')), 'total_amount'], [sequelize.fn('COUNT', sequelize.col('id')), 'count']],
      group: ['transaction_type'],
      raw: true
    });

    const totalWithdraw = await MasterWalletLog.sum('amount', {
      where: { wallet_id: masterWallet.id, transaction_type: ['manual_withdraw', 'refund'] }
    });

    res.status(200).json({
      success: true,
      data: {
        currentBalance: masterWallet.balance,
        totalWithdraw: totalWithdraw || 0,
        statsByType: logsByType,
        createdAt: masterWallet.created_at,
        updatedAt: masterWallet.updated_at
      }
    });
  } catch (error) {
    console.error('Error fetching master wallet summary:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error fetching master wallet summary',
      error: 'Internal server error' 
    });
  }
};

export const exportMasterWalletLogsToExcel = async (req, res) => {
  try {
    const { transaction_type } = req.query;

    const transactionTypeMap = {
      'commission_distribute': 'Phân phối khuyến mãi',
      'manual_deposit': 'Nạp tiền thủ công',
      'manual_withdraw': 'Rút tiền thủ công',
      'refund': 'Hoàn tiền',
      'adjustment': 'Điều chỉnh'
    };

    const masterWallet = await Wallet.findOne({ 
      where: { type: 'master' } 
    });

    if (!masterWallet) {
      return res.status(404).json({ 
        success: false, 
        message: 'Master wallet not found' 
      });
    }

    const whereClause = { wallet_id: masterWallet.id };
    if (transaction_type) {
      whereClause.transaction_type = transaction_type;
    }

    const logs = await MasterWalletLog.findAll({
      where: whereClause,
      order: [['created_at', 'DESC']],
      include: [
        {
          model: User,
          as: 'relatedUser',
          attributes: ['id', 'full_name', 'email', 'phone']
        }
      ]
    });

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Lịch sử ví tổng');

    worksheet.mergeCells('A1:I1');
    worksheet.getCell('A1').value = 'LỊCH SỬ VÍ TỔNG (MASTER WALLET)';
    worksheet.getCell('A1').font = { bold: true, size: 14, color: { argb: 'FFFFFFFF' } };
    worksheet.getCell('A1').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1F4E78' } };
    worksheet.getCell('A1').alignment = { horizontal: 'center', vertical: 'center' };
    worksheet.getRow(1).height = 25;

    worksheet.getCell('A2').value = `Mã ví: ${masterWallet.id}`;
    worksheet.getCell('A3').value = `Số dư hiện tại: ${masterWallet.balance.toLocaleString('vi-VN')} VND`;
    worksheet.getCell('A3').font = { bold: true };
    worksheet.getCell('A4').value = `Tổng logs: ${logs.length}`;
    worksheet.getCell('A4').font = { bold: true };

    const headerRow = worksheet.getRow(6);
    headerRow.values = [
      'STT',
      'Loại giao dịch',
      'Số tiền',
      'Số dư trước',
      'Số dư sau',
      'Lý do',
      'Người dùng liên quan',
      'Ghi chú',
      'Ngày tạo'
    ];

    headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    headerRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF4472C4' } };
    headerRow.alignment = { horizontal: 'center', vertical: 'center', wrapText: true };

    logs.forEach((log, index) => {
      const row = worksheet.getRow(7 + index);
      row.values = [
        index + 1,
        transactionTypeMap[log.transaction_type] || log.transaction_type || 'N/A',
        log.amount?.toLocaleString('vi-VN') || 0,
        log.balance_before?.toLocaleString('vi-VN') || 0,
        log.balance_after?.toLocaleString('vi-VN') || 0,
        log.reason || '',
        log.relatedUser?.full_name || 'N/A',
        log.notes || '',
        log.created_at ? new Date(log.created_at).toLocaleString('vi-VN') : 'N/A'
      ];

      row.eachCell((cell, colNumber) => {
        cell.border = {
          top: { style: 'thin' },
          bottom: { style: 'thin' },
          left: { style: 'thin' },
          right: { style: 'thin' }
        };

        if (colNumber === 3 || colNumber === 4 || colNumber === 5) {
          cell.alignment = { horizontal: 'right' };
        } else {
          cell.alignment = { horizontal: 'left', wrapText: true };
        }

        if (colNumber === 3 || colNumber === 4 || colNumber === 5) {
          cell.numFmt = '#,##0;-#,##0';
        }
      });
    });

    worksheet.columns = [
      { width: 6 },
      { width: 18 },
      { width: 15 },
      { width: 15 },
      { width: 15 },
      { width: 20 },
      { width: 18 },
      { width: 20 },
      { width: 20 }
    ];

    const summaryRow = worksheet.getRow(7 + logs.length + 2);
    summaryRow.getCell(1).value = 'TỔNG CỘNG';
    summaryRow.getCell(1).font = { bold: true };
    
    const totalAmount = logs.reduce((sum, log) => sum + (Number(log.amount) || 0), 0);
    summaryRow.getCell(3).value = totalAmount;
    summaryRow.getCell(3).font = { bold: true };
    summaryRow.getCell(3).numFmt = '#,##0;-#,##0';

    const timestamp = new Date().toLocaleString('vi-VN').replace(/[/:]/g, '-');
    const fileName = `master-wallet-logs-${timestamp}.xlsx`;

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);

    await workbook.xlsx.write(res);
    res.end();

    console.log(`✅ [Export Master Wallet Logs] File: ${fileName}, Logs: ${logs.length}`);
  } catch (error) {
    console.error('Error exporting master wallet logs to Excel:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi server khi xuất lịch sử ví tổng',
      error: 'Internal server error'
    });
  }
};

export const transferForUserWallet = async (req, res) => {
  const { user_id, amount, note } = req.body;
  const parsedAmount = parsePositiveNumber(amount);

  try {
    if (!user_id || parsedAmount === null) {
      return res.status(400).json({
        success: false,
        message: 'Invalid user_id or amount'
      });
    }
    const user = await User.findByPk(user_id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }
    const masterWallet = await Wallet.findOne({ where: { type: 'master' } });
    if (!masterWallet) {
      return res.status(404).json({
        success: false,
        message: 'Master wallet not found'
      });
    }
    let userWallet = await Wallet.findOne({ where: { user_id: user_id, type: 'user' } });
    if (!userWallet) {
      return res.status(404).json({
        success: false,
        message: 'User wallet not found'
      });
    }
    console.log(`So vi tong Amount: ${masterWallet.balance}`);
    const masterBalance = new Big(masterWallet.balance.toString());
    const transferAmount = new Big(parsedAmount.toString());
    if (masterBalance.lt(transferAmount)) {
      return res.status(400).json({
        success: false,
        message: 'Số dư trong ví tổng không đủ'
      });
    }

    const t = await sequelize.transaction();
    try {
      const lockedMaster = await Wallet.findOne({ where: { type: 'master' }, lock: t.LOCK.UPDATE, transaction: t });
      const lockedUser = await Wallet.findOne({ where: { user_id: user_id, type: 'user' }, lock: t.LOCK.UPDATE, transaction: t });
      if (!lockedMaster || !lockedUser) {
        await t.rollback();
        return res.status(404).json({ success: false, message: 'Master/User wallet not found' });
      }
      if (new Big(lockedMaster.balance.toString()).lt(transferAmount)) {
        await t.rollback();
        return res.status(400).json({ success: false, message: 'Số dư trong ví tổng không đủ' });
      }
      const masterBalanceBefore = lockedMaster.balance;
      await lockedMaster.decrement('balance', { by: parsedAmount, transaction: t });
      await lockedMaster.reload({ transaction: t });
      const userBalanceBefore = lockedUser.balance;
      await lockedUser.increment('balance', { by: parsedAmount, transaction: t });
      await lockedUser.reload({ transaction: t });
      await MasterWalletLog.create({
        wallet_id: lockedMaster.id,
        transaction_type: 'adjustment',
        amount: parsedAmount,
        balance_before: masterBalanceBefore,
        balance_after: lockedMaster.balance,
        reason: `Chuyển tiền từ ví tổng sang ví người dùng ID ${user_id} - ${user.full_name || user.email || user.phone}. Số tiền: ${parsedAmount}`,
        related_user_id: user_id,
        created_by: req.user?.id || null,
        notes: note || `Chuyển tiền cho cho user ID ${user_id} - Tên: ${user.full_name || user.email || user.phone}`
      }, { transaction: t });
      await Transaction.create({
        wallet_id: lockedUser.id,
        user_id: user_id,
        type: 'transfer_in',
        fluctuation_type: 'increase',
        amount: parsedAmount,
        balance_after: lockedUser.balance,
        status: 'completed',
        created_by: req.user?.id || null,
        note: `Nhận tiền từ ví tổng. Số tiền: ${parsedAmount}, Ghi chú: ${note || ''}`
      }, { transaction: t });
      await t.commit();
      console.log(`✅ [Transfer from MasterWallet to UserWallet] UserID: ${user_id}, Amount: ${parsedAmount}, MasterBalanceBefore: ${masterBalanceBefore}, MasterBalanceAfter: ${lockedMaster.balance}, UserBalanceBefore: ${userBalanceBefore}, UserBalanceAfter: ${lockedUser.balance}, Note: ${note}`);
      res.status(200).json({
        success: true,
        message: 'Chuyển tiền từ ví tổng sang ví người dùng thành công',
        data: {
          masterWallet: {
            id: lockedMaster.id,
            balance: lockedMaster.balance
          },
          userWallet: {
            id: lockedUser.id,
            balance: lockedUser.balance
          }
        }
      });
    } catch (error) {
      if (!t.finished) await t.rollback();
      console.error('Rollback =======');
      throw error;
    }
  } catch (error) {
    console.error('Error transferring from master wallet to user wallet:', error);
    res.status(500).json({
      success: false,
      message: 'Error transferring from master wallet to user wallet',
      error: 'Internal server error'
    });
  }
  
}

