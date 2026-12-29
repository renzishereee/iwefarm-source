import { RankCondition } from '../models/RankCondition.js';

const parsePositiveInt = (value, fallback = null) => {
  const number = Number(value);
  return Number.isInteger(number) && number > 0 ? number : fallback;
};

export const getAllRankConditions = async (req, res) => {
  try {
    let { page = 1, limit = 10 } = req.query;
    page = parsePositiveInt(page, 1);
    limit = parsePositiveInt(limit, 10);
    limit = Math.min(limit, 100);
    const offset = (page - 1) * limit;

    const { count, rows } = await RankCondition.findAndCountAll({
      order: [['rank', 'ASC']],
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
  } catch (error) {
    res.status(500).json({ success: false, message: 'Lỗi server', error: 'Internal server error' });
  }
};

export const getRankConditionById = async (req, res) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ success: false, message: 'ID điều kiện rank không hợp lệ' });
    const condition = await RankCondition.findByPk(id);
    if (!condition) return res.status(404).json({ success: false, message: 'Không tìm thấy điều kiện rank' });
    res.json({ success: true, data: condition });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Lỗi server', error: 'Internal server error' });
  }
};

export const createRankCondition = async (req, res) => {
  try {
    const data = req.body;
    const maxRank = await RankCondition.max('rank');
    const nextRank = (isNaN(maxRank) ? 0 : maxRank) + 1;
    data.rank = nextRank;
    const created = await RankCondition.create(data);
    res.status(201).json({ success: true, data: created });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Lỗi server', error: 'Internal server error' });
  }
};

export const updateRankCondition = async (req, res) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ success: false, message: 'ID điều kiện rank không hợp lệ' });
    const data = req.body;
    const condition = await RankCondition.findByPk(id);
    if (!condition) return res.status(404).json({ success: false, message: 'Không tìm thấy điều kiện rank' });
    await condition.update(data);
    res.json({ success: true, data: condition });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Lỗi server', error: 'Internal server error' });
  }
};

export const deleteRankCondition = async (req, res) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ success: false, message: 'ID điều kiện rank không hợp lệ' });
    const condition = await RankCondition.findByPk(id);
    if (!condition) return res.status(404).json({ success: false, message: 'Không tìm thấy điều kiện rank' });
    await condition.destroy();
    res.json({ success: true, message: 'Đã xóa điều kiện rank' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Lỗi server', error: 'Internal server error' });
  }
};
