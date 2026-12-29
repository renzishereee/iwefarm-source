import { CommissionLevel } from '../models/CommissionLevel.js';
import { Op } from 'sequelize';

const parsePositiveInt = (value, fallback = null) => {
  const number = Number(value);
  return Number.isInteger(number) && number > 0 ? number : fallback;
};

const parsePagination = (query) => {
  const page = parsePositiveInt(query.page, 1);
  const limit = Math.min(parsePositiveInt(query.limit, 10), 100);
  return { page, limit };
};

export const CommissionLevelController = {
  async list(req, res) {
    try {
      const { level } = req.query;
      const where = {};
      if (level) where.level = level;
      const { page, limit } = parsePagination(req.query);
      const offset = (page - 1) * limit;
      const { count, rows } = await CommissionLevel.findAndCountAll({
        where,
        order: [['level', 'ASC']],
        limit,
        offset
      });
      res.json({
        success: true,
        data: rows,
        pagination: {
          currentPage: page,
          totalPages: Math.ceil(count / limit),
          totalItems: count,
          itemsPerPage: limit
        }
      });
    } catch (err) {
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  },

  async detail(req, res) {
    try {
      const id = parsePositiveInt(req.params.id);
      if (!id) return res.status(400).json({ success: false, message: 'id cấp hoa hồng không hợp lệ' });

      const level = await CommissionLevel.findByPk(id);
      if (!level) return res.status(404).json({ success: false, message: 'Không tìm thấy cấp hoa hồng' });
      res.json({ success: true, data: level });
    } catch (err) {
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  },

  async create(req, res) {
    try {
      const data = { ...req.body };
      const maxLevel = await CommissionLevel.max('level') || 0;
      data.level = maxLevel + 1;
      const created = await CommissionLevel.create(data);
      res.status(201).json({ success: true, data: created });
    } catch (err) {
      res.status(400).json({ success: false, message: 'Internal server error' });
    }
  },

  async update(req, res) {
    try {
      const id = parsePositiveInt(req.params.id);
      if (!id) return res.status(400).json({ success: false, message: 'id cấp hoa hồng không hợp lệ' });

      const data = req.body;
      const level = await CommissionLevel.findByPk(id);
      if (!level) return res.status(404).json({ success: false, message: 'Không tìm thấy cấp hoa hồng' });
      await level.update(data);
      res.json({ success: true, data: level });
    } catch (err) {
      res.status(400).json({ success: false, message: 'Internal server error' });
    }
  },

  async remove(req, res) {
    try {
      const id = parsePositiveInt(req.params.id);
      if (!id) return res.status(400).json({ success: false, message: 'id cấp hoa hồng không hợp lệ' });

      const level = await CommissionLevel.findByPk(id);
      if (!level) return res.status(404).json({ success: false, message: 'Không tìm thấy cấp hoa hồng' });
      await level.destroy();
      res.json({ success: true, message: 'Đã xóa thành công' });
    } catch (err) {
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  }
};
