import { Branch, BranchProcessedProductLog, User } from "../models/index.js";
import { Op } from "sequelize";

const getSingleValue = (value) => Array.isArray(value) ? value[0] : value;

const parsePositiveInt = (value, fallback = null) => {
  const number = Number(getSingleValue(value));
  return Number.isInteger(number) && number > 0 ? number : fallback;
};

const parseOptionalDate = (value) => {
  if (!value) return null;
  const date = new Date(getSingleValue(value));
  return Number.isNaN(date.getTime()) ? null : date;
};



export const getAllLogs = async (req, res) => {
  try {
    const { page = 1, limit = 10, action, branch_id, actor_id, start_date, end_date } = req.query;
    const parsedPage = parsePositiveInt(page, 1);
    const parsedLimit = Math.min(parsePositiveInt(limit, 10), 100);
    const offset = (parsedPage - 1) * parsedLimit;

    const whereClause = {};

    if (action) {
      whereClause.action = action;
    }
    const parsedBranchId = parsePositiveInt(branch_id);
    if (branch_id) {
      if (!parsedBranchId) {
        return res.status(400).json({
          success: false,
          message: "branch_id không hợp lệ",
        });
      }
      whereClause.branch_id = parsedBranchId;
    }
    const parsedActorId = parsePositiveInt(actor_id);
    if (actor_id) {
      if (!parsedActorId) {
        return res.status(400).json({
          success: false,
          message: "actor_id không hợp lệ",
        });
      }
      whereClause.actor_id = parsedActorId;
    }

    if (start_date || end_date) {
      const startDate = parseOptionalDate(start_date);
      const endDate = parseOptionalDate(end_date);
      if ((start_date && !startDate) || (end_date && !endDate)) {
        return res.status(400).json({
          success: false,
          message: "Khoảng thời gian không hợp lệ",
        });
      }
      whereClause.created_at = {};
      if (startDate) {
        whereClause.created_at[Op.gte] = startDate;
      }
      if (endDate) {
        whereClause.created_at[Op.lte] = endDate;
      }
    }

    const user_id = req.user.id;
    const userRole = req.user.role;

    const user = await User.findByPk(user_id);

    if (userRole === 'manager' && user && user.branch_id) {
      whereClause.branch_id = user.branch_id;
    }

    const { count, rows } = await BranchProcessedProductLog.findAndCountAll({
      where: whereClause,
      include: [
        {
          model: User,
          as: 'actor',
          attributes: ['id', 'full_name', 'email'],
          required: false
        },
        {
            model: Branch,
        }
      ],
      limit: parsedLimit,
      offset: offset,
      order: [['created_at', 'DESC']]
    });

    res.json({
      success: true,
      data: {
        logs: rows,
        pagination: {
          currentPage: parsedPage,
          totalPages: Math.ceil(count / parsedLimit),
          totalItems: count,
          itemsPerPage: parsedLimit,
        },
      },
    });
  } catch (error) {
    console.error("Get all logs error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi lấy tất cả log",
      error: 'Internal server error'
    });
  }
};
