import { Rank, User } from "../models/index.js";
import { Op } from "sequelize";

const parsePositiveInt = (value, fallback = null) => {
  const number = Number(value);
  return Number.isInteger(number) && number > 0 ? number : fallback;
};

export const getRanks = async (req, res) => {
  try {
    const { page = 1, limit = 10, search } = req.query;
    const parsedPage = parsePositiveInt(page, 1);
    const parsedLimit = Math.min(parsePositiveInt(limit, 10), 100);
    const offset = (parsedPage - 1) * parsedLimit;

    const whereClause = {};

    if (search) {
      whereClause[Op.or] = [
        { name: { [Op.like]: `%${search}%` } },
        { code: { [Op.like]: `%${search}%` } },
      ];
    }

    const { count, rows } = await Rank.findAndCountAll({
      where: whereClause,
     
      limit: parsedLimit,
      offset,
      order: [["level", "ASC"]],
    });

    res.json({
      success: true,
      data: {
        ranks: rows,
        pagination: {
          currentPage: parsedPage,
          totalPages: Math.ceil(count / parsedLimit),
          totalItems: count,
          itemsPerPage: parsedLimit,
        },
      },
    });
  } catch (error) {
    console.error("Get ranks error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi lấy danh sách cấp bậc",
    });
  }
};

export const getRankById = async (req, res) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ success: false, message: "ID cấp bậc không hợp lệ" });

    const rank = await Rank.findByPk(id, {
    });

    if (!rank) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy cấp bậc",
      });
    }

    res.json({
      success: true,
      data: rank,
    });
  } catch (error) {
    console.error("Get rank by ID error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi lấy thông tin cấp bậc",
    });
  }
};

export const createRank = async (req, res) => {
  try {
    const { code, name, level ,color} = req.body;

    if (!code || !name || !level) {
      return res.status(400).json({
        success: false,
        message: "Mã, tên và cấp bậc là bắt buộc",
      });
    }

    const parsedLevel = parsePositiveInt(level);
    if (!parsedLevel) {
      return res.status(400).json({ success: false, message: "Cấp bậc không hợp lệ" });
    }

    const existingCode = await Rank.findOne({ where: { code } });
    if (existingCode) {
      return res.status(400).json({
        success: false,
        message: "Mã cấp bậc này đã tồn tại",
      });
    }

    const existingLevel = await Rank.findOne({ where: { level: parsedLevel } });
    if (existingLevel) {
      return res.status(400).json({
        success: false,
        message: "Cấp bậc này đã tồn tại",
      });
    }

    const rankData = {
      code,
      name,
      level: parsedLevel,
      color
    };

    const rank = await Rank.create(rankData);

    res.status(201).json({
      success: true,
      message: "Tạo cấp bậc thành công",
      data: rank,
    });
  } catch (error) {
    console.error("Create rank error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi tạo cấp bậc",
    });
  }
};

export const updateRank = async (req, res) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ success: false, message: "ID cấp bậc không hợp lệ" });
    const { code, name, level, color } = req.body;
    const parsedLevel = level !== undefined ? parsePositiveInt(level) : undefined;
    if (parsedLevel === null) {
      return res.status(400).json({ success: false, message: "Cấp bậc không hợp lệ" });
    }

    const rank = await Rank.findByPk(id);
    if (!rank) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy cấp bậc",
      });
    }

    if (code !== undefined && code !== rank.code) {
      const existingCode = await Rank.findOne({ where: { code } });
      if (existingCode) {
        return res.status(400).json({
          success: false,
          message: "Mã cấp bậc này đã tồn tại",
        });
      }
    }

    if (parsedLevel !== undefined && parsedLevel !== rank.level) {
      const existingLevel = await Rank.findOne({ where: { level: parsedLevel } });
      if (existingLevel) {
        return res.status(400).json({
          success: false,
          message: "Cấp bậc này đã tồn tại",
        });
      }
    }

    const updateData = {};
    if (code !== undefined) updateData.code = code;
    if (name !== undefined) updateData.name = name;
    if (parsedLevel !== undefined) updateData.level = parsedLevel;
    if (color !== undefined) updateData.color = color;

    await rank.update(updateData);

    res.json({
      success: true,
      message: "Cập nhật cấp bậc thành công",
      data: rank,
    });
  } catch (error) {
    console.error("Update rank error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi cập nhật cấp bậc",
    });
  }
};

export const deleteRank = async (req, res) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ success: false, message: "ID cấp bậc không hợp lệ" });

    const rank = await Rank.findByPk(id);
    if (!rank) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy cấp bậc",
      });
    }

    const userCount = await User.count({
      where: { rank_id: id },
    });

    if (userCount > 0) {
      return res.status(400).json({
        success: false,
        message: `Không thể xóa cấp bậc này vì có ${userCount} người dùng đang sử dụng`,
      });
    }

    await rank.destroy();

    res.json({
      success: true,
      message: "Xóa cấp bậc thành công",
    });
  } catch (error) {
    console.error("Delete rank error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi xóa cấp bậc",
    });
  }
};
