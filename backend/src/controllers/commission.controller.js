import { CommissionLog, User, Order, OrderItem, Wallet, Transaction } from "../models/index.js";
import { Op } from "sequelize";
import { sequelize } from '../config/database.js';

const parsePositiveInt = (value, fallback = null) => {
  const number = Number(value);
  return Number.isInteger(number) && number > 0 ? number : fallback;
};

const parseNonNegativeInt = (value, fallback = null) => {
  const number = Number(value);
  return Number.isInteger(number) && number >= 0 ? number : fallback;
};

const parseNonNegativeNumber = (value, fallback = null) => {
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? number : fallback;
};

const parsePagination = (query, defaultLimit = 20) => {
  const page = parsePositiveInt(query.page, 1);
  const limit = Math.min(parsePositiveInt(query.limit, defaultLimit), 100);
  return { page, limit, offset: (page - 1) * limit };
};

const parseDateRange = (startDateValue, endDateValue) => {
  const range = {};
  if (startDateValue) {
    const startDate = new Date(startDateValue);
    if (Number.isNaN(startDate.getTime())) return { error: 'start_date không hợp lệ' };
    range[Op.gte] = startDate;
  }
  if (endDateValue) {
    const endDate = new Date(endDateValue);
    if (Number.isNaN(endDate.getTime())) return { error: 'end_date không hợp lệ' };
    range[Op.lte] = endDate;
  }
  return { range };
};

const applyDateRange = (whereClause, startDate, endDate) => {
  if (!startDate && !endDate) return null;
  const parsedRange = parseDateRange(startDate, endDate);
  if (parsedRange.error) return parsedRange.error;
  whereClause.created_at = parsedRange.range;
  return null;
};

export const getCommissionLogs = async (req, res) => {
  try {
    const { 
      page = 1, 
      limit = 20, 
      from_user_id, 
      to_user_id, 
      order_id, 
      level,
      start_date,
      end_date,
      amount_min,
      amount_max
    } = req.query;

    const { page: parsedPage, limit: parsedLimit, offset } = parsePagination(req.query);
    const whereClause = {};

    if (from_user_id) {
      const fromUserId = parsePositiveInt(from_user_id);
      if (!fromUserId) return res.status(400).json({ success: false, message: 'from_user_id không hợp lệ' });
      whereClause.from_user_id = fromUserId;
    }
    
    if (to_user_id) {
      const toUserId = parsePositiveInt(to_user_id);
      if (!toUserId) return res.status(400).json({ success: false, message: 'to_user_id không hợp lệ' });
      whereClause.to_user_id = toUserId;
    }
    
    if (order_id) {
      const orderId = parsePositiveInt(order_id);
      if (!orderId) return res.status(400).json({ success: false, message: 'order_id không hợp lệ' });
      whereClause.order_id = orderId;
    }
    
    if (level !== undefined) {
      const parsedLevel = parseNonNegativeInt(level);
      if (parsedLevel === null) return res.status(400).json({ success: false, message: 'level không hợp lệ' });
      whereClause.level = parsedLevel;
    }
    
    const dateError = applyDateRange(whereClause, start_date, end_date);
    if (dateError) {
      return res.status(400).json({ success: false, message: dateError });
    }
    
    if (amount_min || amount_max) {
      const amountMin = amount_min ? parseNonNegativeNumber(amount_min) : null;
      const amountMax = amount_max ? parseNonNegativeNumber(amount_max) : null;
      if ((amount_min && amountMin === null) || (amount_max && amountMax === null)) {
        return res.status(400).json({ success: false, message: 'Khoảng tiền không hợp lệ' });
      }
      whereClause.amount = {};
      if (amountMin !== null) whereClause.amount[Op.gte] = amountMin;
      if (amountMax !== null) whereClause.amount[Op.lte] = amountMax;
    }

    const { count, rows } = await CommissionLog.findAndCountAll({
      where: whereClause,
      include: [
        {
          model: User,
          as: 'fromUser',
          foreignKey: 'from_user_id',
          attributes: ['id', 'full_name', 'email', 'phone', 'avatar_url']
        },
        {
          model: User,
          as: 'toUser', 
          foreignKey: 'to_user_id',
          attributes: ['id', 'full_name', 'email', 'phone', 'avatar_url']
        },
        {
          model: Order,
          foreignKey: 'order_id',
          attributes: ['id', 'total_amount', 'status', 'created_at'],
          required: false
        }
      ],
      limit: parsedLimit,
      offset,
      order: [['created_at', 'DESC']]
    });

    const totalAmount = await CommissionLog.sum('amount', { where: whereClause }) || 0;

    res.json({
      success: true,
      data: {
        commission_logs: rows,
        summary: {
          total_records: count,
          total_amount: totalAmount
        },
        pagination: {
          currentPage: parsedPage,
          totalPages: Math.ceil(count / parsedLimit),
          totalItems: count,
          itemsPerPage: parsedLimit
        }
      }
    });

  } catch (error) {
    console.error("Get commission logs error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi lấy danh sách log hoa hồng"
    });
  }
};

export const getCommissionStatsByTime = async (req, res) => {
  try {
    const { 
      period = 'month',
      start_date,
      end_date,
      user_id,
      type = 'received'
    } = req.query;

    const whereClause = {};
    const allowedTypes = ['received', 'sent'];
    if (!allowedTypes.includes(type)) {
      return res.status(400).json({ success: false, message: 'type không hợp lệ' });
    }
    
    if (user_id) {
      const userId = parsePositiveInt(user_id);
      if (!userId) return res.status(400).json({ success: false, message: 'user_id không hợp lệ' });
      if (type === 'received') {
        whereClause.to_user_id = userId;
      } else if (type === 'sent') {
        whereClause.from_user_id = userId;
      }
    }

    const dateError = applyDateRange(whereClause, start_date, end_date);
    if (dateError) {
      return res.status(400).json({ success: false, message: dateError });
    }

    let dateFormat;
    switch (period) {
      case 'day':
        dateFormat = '%Y-%m-%d';
        break;
      case 'week':
        dateFormat = '%Y-%u';
        break;
      case 'month':
        dateFormat = '%Y-%m';
        break;
      case 'year':
        dateFormat = '%Y';
        break;
      default:
        return res.status(400).json({ success: false, message: 'period không hợp lệ' });
    }

    const stats = await CommissionLog.findAll({
      where: whereClause,
      attributes: [
        [sequelize.fn('DATE_FORMAT', sequelize.col('created_at'), dateFormat), 'period'],
        [sequelize.fn('COUNT', sequelize.col('id')), 'total_transactions'],
        [sequelize.fn('SUM', sequelize.col('amount')), 'total_amount'],
        [sequelize.fn('AVG', sequelize.col('amount')), 'avg_amount'],
        [sequelize.fn('MIN', sequelize.col('amount')), 'min_amount'],
        [sequelize.fn('MAX', sequelize.col('amount')), 'max_amount']
      ],
      group: [sequelize.fn('DATE_FORMAT', sequelize.col('created_at'), dateFormat)],
      order: [[sequelize.fn('DATE_FORMAT', sequelize.col('created_at'), dateFormat), 'DESC']]
    });

    const totalStats = await CommissionLog.findOne({
      where: whereClause,
      attributes: [
        [sequelize.fn('COUNT', sequelize.col('id')), 'total_transactions'],
        [sequelize.fn('SUM', sequelize.col('amount')), 'total_amount'],
        [sequelize.fn('AVG', sequelize.col('amount')), 'avg_amount']
      ]
    });

    res.json({
      success: true,
      data: {
        period_stats: stats,
        overall_stats: totalStats,
        filter: {
          period,
          start_date,
          end_date,
          user_id,
          type
        }
      }
    });

  } catch (error) {
    console.error("Get commission stats by time error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi thống kê hoa hồng theo thời gian"
    });
  }
};

export const getCommissionStatsByUser = async (req, res) => {
  try {
    const { 
      page = 1, 
      limit = 20,
      start_date,
      end_date,
      type = 'received',
      sort_by = 'total_amount',
      sort_order = 'desc'
    } = req.query;

    const { page: parsedPage, limit: parsedLimit, offset } = parsePagination(req.query);
    const whereClause = {};
    const allowedTypes = ['received', 'sent', 'both'];
    const allowedSortBy = ['total_amount', 'total_transactions', 'avg_amount'];
    const safeSortOrder = String(sort_order).toLowerCase() === 'asc' ? 'ASC' : 'DESC';
    if (!allowedTypes.includes(type)) {
      return res.status(400).json({ success: false, message: 'type không hợp lệ' });
    }
    if (!allowedSortBy.includes(sort_by)) {
      return res.status(400).json({ success: false, message: 'sort_by không hợp lệ' });
    }
    
    const dateError = applyDateRange(whereClause, start_date, end_date);
    if (dateError) {
      return res.status(400).json({ success: false, message: dateError });
    }

    let userStats = [];
    
    if (type === 'received' || type === 'both') {
      const receivedStats = await CommissionLog.findAll({
        where: whereClause,
        attributes: [
          'to_user_id',
          [sequelize.fn('COUNT', sequelize.col('id')), 'total_transactions'],
          [sequelize.fn('SUM', sequelize.col('amount')), 'total_amount'],
          [sequelize.fn('AVG', sequelize.col('amount')), 'avg_amount'],
          [sequelize.fn('MIN', sequelize.col('amount')), 'min_amount'],
          [sequelize.fn('MAX', sequelize.col('amount')), 'max_amount']
        ],
        include: [
          {
            model: User,
            as: 'toUser',
            foreignKey: 'to_user_id',
            attributes: ['id', 'full_name', 'email', 'phone', 'avatar_url', 'rank_id']
          }
        ],
        group: ['to_user_id'],
        order: [[sequelize.literal(sort_by), safeSortOrder]]
      });

      if (type === 'received') {
        userStats = receivedStats.map(stat => ({
          ...stat.toJSON(),
          user: stat.toUser,
          user_id: stat.to_user_id,
          stat_type: 'received'
        }));
      } else {
        userStats = userStats.concat(receivedStats.map(stat => ({
          ...stat.toJSON(),
          user: stat.toUser,
          user_id: stat.to_user_id,
          stat_type: 'received'
        })));
      }
    }

    if (type === 'sent' || type === 'both') {
      const sentStats = await CommissionLog.findAll({
        where: whereClause,
        attributes: [
          'from_user_id',
          [sequelize.fn('COUNT', sequelize.col('id')), 'total_transactions'],
          [sequelize.fn('SUM', sequelize.col('amount')), 'total_amount'],
          [sequelize.fn('AVG', sequelize.col('amount')), 'avg_amount'],
          [sequelize.fn('MIN', sequelize.col('amount')), 'min_amount'],
          [sequelize.fn('MAX', sequelize.col('amount')), 'max_amount']
        ],
        include: [
          {
            model: User,
            as: 'fromUser',
            foreignKey: 'from_user_id', 
            attributes: ['id', 'full_name', 'email', 'phone', 'avatar_url', 'rank_id']
          }
        ],
        group: ['from_user_id'],
        order: [[sequelize.literal(sort_by), safeSortOrder]]
      });

      if (type === 'sent') {
        userStats = sentStats.map(stat => ({
          ...stat.toJSON(),
          user: stat.fromUser,
          user_id: stat.from_user_id,
          stat_type: 'sent'
        }));
      } else {
        userStats = userStats.concat(sentStats.map(stat => ({
          ...stat.toJSON(),
          user: stat.fromUser,
          user_id: stat.from_user_id,
          stat_type: 'sent'
        })));
      }
    }

    const totalItems = userStats.length;
    const paginatedStats = userStats.slice(offset, offset + parsedLimit);

    res.json({
      success: true,
      data: {
        user_stats: paginatedStats,
        pagination: {
          currentPage: parsedPage,
          totalPages: Math.ceil(totalItems / parsedLimit),
          totalItems,
          itemsPerPage: parsedLimit
        },
        filter: {
          start_date,
          end_date,
          type,
          sort_by,
          sort_order: safeSortOrder.toLowerCase()
        }
      }
    });

  } catch (error) {
    console.error("Get commission stats by user error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi thống kê hoa hồng theo user"
    });
  }
};

export const getCommissionStatsByLevel = async (req, res) => {
  try {
    const { 
      start_date,
      end_date,
      user_id
    } = req.query;

    const whereClause = {};
    
    const dateError = applyDateRange(whereClause, start_date, end_date);
    if (dateError) {
      return res.status(400).json({ success: false, message: dateError });
    }
    
    if (user_id) {
      const userId = parsePositiveInt(user_id);
      if (!userId) return res.status(400).json({ success: false, message: 'user_id không hợp lệ' });
      whereClause[Op.or] = [
        { from_user_id: userId },
        { to_user_id: userId }
      ];
    }

    const levelStats = await CommissionLog.findAll({
      where: whereClause,
      attributes: [
        'level',
        [sequelize.fn('COUNT', sequelize.col('id')), 'total_transactions'],
        [sequelize.fn('SUM', sequelize.col('amount')), 'total_amount'],
        [sequelize.fn('AVG', sequelize.col('amount')), 'avg_amount']
      ],
      group: ['level'],
      order: [['level', 'ASC']]
    });

    const levelMap = {
      0: 'Direct (Trực tiếp)',
      1: 'F1 (Cấp 1)',
      2: 'F2 (Cấp 2)', 
      3: 'F3 (Cấp 3)',
      4: 'F4 (Cấp 4)',
      99: 'VIP'
    };

    const statsWithNames = levelStats.map(stat => ({
      ...stat.toJSON(),
      level_name: levelMap[stat.level] || `Level ${stat.level}`
    }));

    res.json({
      success: true,
      data: {
        level_stats: statsWithNames,
        filter: {
          start_date,
          end_date,
          user_id
        }
      }
    });

  } catch (error) {
    console.error("Get commission stats by level error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi thống kê hoa hồng theo level"
    });
  }
};

export const getUserCommissionDetail = async (req, res) => {
  try {
    const userId = parsePositiveInt(req.params.user_id);
    if (!userId) {
      return res.status(400).json({ success: false, message: 'user_id không hợp lệ' });
    }
    const { 
      start_date,
      end_date,
      type = 'both'
    } = req.query;

    const { page, limit, offset } = parsePagination(req.query);
    if (!['received', 'sent', 'both'].includes(type)) {
      return res.status(400).json({ success: false, message: 'type không hợp lệ' });
    }
    let whereClause = {};
    
    const detailDateError = applyDateRange(whereClause, start_date, end_date);
    if (detailDateError) {
      return res.status(400).json({ success: false, message: detailDateError });
    }

    if (type === 'received') {
      whereClause.to_user_id = userId;
    } else if (type === 'sent') {
      whereClause.from_user_id = userId;
    } else {
      whereClause[Op.or] = [
        { from_user_id: userId },
        { to_user_id: userId }
      ];
    }

    const { count, rows } = await CommissionLog.findAndCountAll({
      where: whereClause,
      include: [
        {
          model: User,
          as: 'fromUser',
          foreignKey: 'from_user_id',
          attributes: ['id', 'full_name', 'email', 'phone', 'avatar_url']
        },
        {
          model: User,
          as: 'toUser',
          foreignKey: 'to_user_id', 
          attributes: ['id', 'full_name', 'email', 'phone', 'avatar_url']
        },
        {
          model: Order,
          foreignKey: 'order_id',
          attributes: ['id', 'total_amount', 'status'],
          required: false
        }
      ],
      limit,
      offset,
      order: [['created_at', 'DESC']]
    });

    const [receivedTotal, sentTotal] = await Promise.all([
      CommissionLog.sum('amount', { 
        where: { 
          ...whereClause,
          to_user_id: userId 
        } 
      }) || 0,
      CommissionLog.sum('amount', { 
        where: { 
          ...whereClause,
          from_user_id: userId 
        } 
      }) || 0
    ]);

    res.json({
      success: true,
      data: {
        commission_logs: rows,
        summary: {
          total_received: receivedTotal,
          total_sent: sentTotal,
          net_commission: receivedTotal - sentTotal
        },
        pagination: {
          currentPage: page,
          totalPages: Math.ceil(count / limit),
          totalItems: count,
          itemsPerPage: limit
        }
      }
    });

  } catch (error) {
    console.error("Get user commission detail error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi lấy chi tiết hoa hồng user"
    });
  }
};

export const getCommissionDashboard = async (req, res) => {
  try {
    const { 
      start_date,
      end_date
    } = req.query;

    const whereClause = {};
    
    const dateError = applyDateRange(whereClause, start_date, end_date);
    if (dateError) {
      return res.status(400).json({ success: false, message: dateError });
    }

    const [
      totalStats,
      levelStats,
      top10Receivers,
      top10Senders,
      recentLogs
    ] = await Promise.all([
      CommissionLog.findOne({
        where: whereClause,
        attributes: [
          [sequelize.fn('COUNT', sequelize.col('id')), 'total_transactions'],
          [sequelize.fn('SUM', sequelize.col('amount')), 'total_amount'],
          [sequelize.fn('AVG', sequelize.col('amount')), 'avg_amount']
        ]
      }),
      
      CommissionLog.findAll({
        where: whereClause,
        attributes: [
          'level',
          [sequelize.fn('COUNT', sequelize.col('id')), 'total_transactions'],
          [sequelize.fn('SUM', sequelize.col('amount')), 'total_amount']
        ],
        group: ['level'],
        order: [['level', 'ASC']]
      }),
      
      CommissionLog.findAll({
        where: whereClause,
        attributes: [
          'to_user_id',
          [sequelize.fn('SUM', sequelize.col('amount')), 'total_received']
        ],
        include: [{
          model: User,
          as: 'toUser',
          foreignKey: 'to_user_id',
          attributes: ['id', 'full_name', 'email', 'avatar_url']
        }],
        group: ['to_user_id'],
        order: [[sequelize.literal('total_received'), 'DESC']],
        limit: 10
      }),
      
      CommissionLog.findAll({
        where: whereClause,
        attributes: [
          'from_user_id',
          [sequelize.fn('SUM', sequelize.col('amount')), 'total_generated']
        ],
        include: [{
          model: User,
          as: 'fromUser',
          foreignKey: 'from_user_id',
          attributes: ['id', 'full_name', 'email', 'avatar_url']
        }],
        group: ['from_user_id'],
        order: [[sequelize.literal('total_generated'), 'DESC']],
        limit: 10
      }),
      
      CommissionLog.findAll({
        where: whereClause,
        include: [
          {
            model: User,
            as: 'fromUser',
            foreignKey: 'from_user_id',
            attributes: ['id', 'full_name', 'avatar_url']
          },
          {
            model: User,
            as: 'toUser',
            foreignKey: 'to_user_id',
            attributes: ['id', 'full_name', 'avatar_url']
          }
        ],
        order: [['created_at', 'DESC']],
        limit: 10
      })
    ]);

    res.json({
      success: true,
      data: {
        overview: totalStats,
        level_breakdown: levelStats,
        top_receivers: top10Receivers,
        top_generators: top10Senders,
        recent_activities: recentLogs,
        filter: {
          start_date,
          end_date
        }
      }
    });

  } catch (error) {
    console.error("Get commission dashboard error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi lấy dashboard hoa hồng"
    });
  }
};
