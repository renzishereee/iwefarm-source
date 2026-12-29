
import { Order,OrderItem } from "../models/index.js";
import { Op, fn, col, literal } from "sequelize";
import DashboardService from '../services/DashboardService.js';

const parsePositiveInt = (value, fallback = null) => {
  const number = Number(value);
  return Number.isInteger(number) && number > 0 ? number : fallback;
};

const parseYear = (value) => {
  if (value === undefined || value === null || value === '') return null;
  const year = parsePositiveInt(value);
  return year && year >= 1970 && year <= 3000 ? year : null;
};

const parseMonth = (value) => {
  if (value === undefined || value === null || value === '') return null;
  const month = parsePositiveInt(value);
  return month && month >= 1 && month <= 12 ? month : null;
};

const parsePagination = (query, defaultLimit = 31) => {
  const page = parsePositiveInt(query.page, 1);
  const limit = Math.min(parsePositiveInt(query.limit, defaultLimit), 100);
  return { page, limit, offset: (page - 1) * limit };
};

const getYearRange = (year) => ({
  [Op.gte]: new Date(Date.UTC(year, 0, 1)),
  [Op.lt]: new Date(Date.UTC(year + 1, 0, 1)),
});

const getMonthRange = (year, month) => ({
  [Op.gte]: new Date(Date.UTC(year, month - 1, 1)),
  [Op.lt]: new Date(Date.UTC(year, month, 1)),
});

export const getDashboard = async (req, res) => {
  try {
    const { startDate, endDate, periodType } = req.query;
    const data = await DashboardService.getDashboardData({
      startDate,
      endDate,
      periodType,
      user: req.user,
    });
    res.json({ success: true, data });
  } catch (error) {
    console.error('Dashboard API error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

export const getRevenueChart = async (req, res) => {
  try {
    const requestedYear = parseYear(req.query.year);
    const requestedMonth = parseMonth(req.query.month);

    if (req.query.year && !requestedYear) {
      return res.status(400).json({ success: false, message: 'year không hợp lệ' });
    }

    if (req.query.month && !requestedMonth) {
      return res.status(400).json({ success: false, message: 'month không hợp lệ' });
    }

    let where = { status: 'paid' };
    if (requestedYear) {
      where.created_at = getYearRange(requestedYear);
    }
    const revenues = await Order.findAll({
      attributes: [
        [fn('YEAR', col('created_at')), 'year'],
        [fn('MONTH', col('created_at')), 'month'],
        [fn('SUM', col('total_amount')), 'revenue']
      ],
      where,
      group: [fn('YEAR', col('created_at')), fn('MONTH', col('created_at'))],
      order: [[literal('year'), 'ASC'], [literal('month'), 'ASC']]
    });

    if (req.query.daily === 'true') {
      if (!requestedYear || !requestedMonth) {
        return res.status(400).json({ success: false, message: 'Phải truyền đủ year và month khi lấy doanh thu từng ngày.' });
      }
      const year = requestedYear;
      const month = requestedMonth;
      let where = { status: 'paid' };
      where.created_at = getMonthRange(year, month);
      const revenues = await Order.findAll({
        attributes: [
          [fn('YEAR', col('created_at')), 'year'],
          [fn('MONTH', col('created_at')), 'month'],
          [fn('DAY', col('created_at')), 'day'],
          [fn('SUM', col('total_amount')), 'revenue']
        ],
        where,
        group: [fn('YEAR', col('created_at')), fn('MONTH', col('created_at')), fn('DAY', col('created_at'))],
        order: [[literal('year'), 'ASC'], [literal('month'), 'ASC'], [literal('day'), 'ASC']]
      });
      const revenueMap = {};
      for (const r of revenues) {
        const day = parseInt(r.get('day'));
        const revenue = parseFloat(r.get('revenue'));
        revenueMap[day] = revenue;
      }
      const daysInMonth = new Date(year, month, 0).getDate();
      const { page, limit, offset } = parsePagination(req.query);
      const result = [];
      for (let day = 1; day <= daysInMonth; day++) {
        result.push({
          year,
          month,
          day,
          revenue: revenueMap[day] || 0
        });
      }
      const paged = result.slice(offset, offset + limit);
      return res.json({
        success: true,
        data: paged,
        pagination: {
          currentPage: page,
          totalPages: Math.ceil(daysInMonth / limit),
          totalItems: daysInMonth,
          itemsPerPage: limit
        }
      });
    }
    let result = [];
    if (requestedYear) {
      const year = requestedYear;
      const revenueMap = {};
      for (const r of revenues) {
        const y = parseInt(r.get('year'));
        const m = parseInt(r.get('month'));
        const revenue = parseFloat(r.get('revenue'));
        if (y === year) revenueMap[m] = revenue;
      }
      if (req.query.month) {
        const month = requestedMonth;
        const dayWhere = {
          status: 'paid',
          created_at: getMonthRange(year, month)
        };
        const dayRevenues = await Order.findAll({
          attributes: [
            [fn('DAY', col('created_at')), 'day'],
            [fn('SUM', col('total_amount')), 'revenue']
          ],
          where: dayWhere,
          group: [fn('DAY', col('created_at'))],
          order: [[literal('day'), 'ASC']]
        });
        const dayRevenueMap = {};
        for (const d of dayRevenues) {
          const day = parseInt(d.get('day'));
          const revenue = parseFloat(d.get('revenue'));
          dayRevenueMap[day] = revenue;
        }
        const daysInMonth = new Date(year, month, 0).getDate();
        for (let day = 1; day <= daysInMonth; day++) {
          result.push({
            year,
            month,
            day,
            revenue: dayRevenueMap[day] || 0
          });
        }
      } else {
        for (let month = 1; month <= 12; month++) {
          result.push({
            year,
            month,
            revenue: revenueMap[month] || 0
          });
        }
      }
    } else {
      const revenueMap = {};
      for (const r of revenues) {
        const year = parseInt(r.get('year'));
        const month = parseInt(r.get('month'));
        const revenue = parseFloat(r.get('revenue'));
        if (!revenueMap[year]) revenueMap[year] = {};
        revenueMap[year][month] = revenue;
      }
      const years = Object.keys(revenueMap).map(Number);
      for (const year of years) {
        for (let month = 1; month <= 12; month++) {
          result.push({
            year,
            month,
            revenue: revenueMap[year][month] || 0
          });
        }
      }
    }
    res.json({ success: true, data: result });
  } catch (error) {
    console.error('Get revenue chart error:', error);
    res.status(500).json({ success: false, message: 'Lỗi server khi lấy biểu đồ doanh thu' });
  }
};

