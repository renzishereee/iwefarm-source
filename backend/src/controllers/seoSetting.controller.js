import { Seo } from '../models/Seo.js';
import { Op } from 'sequelize';

const parsePositiveInt = (value) => {
  const number = Number(value);
  return Number.isInteger(number) && number > 0 ? number : null;
};

export const getSeoSettings = async (req, res) => {
  try {

    const { page_name } = req.query;
    const whereClause = {};
    if (page_name) {
      whereClause.page = { [Op.like]: `%${page_name}%` };
    }

    const {  rows } = await Seo.findAndCountAll({
      where: whereClause,
      order: [['id', 'ASC']]
    });

    res.json({
      success: true,
      data: rows,
    });
  } catch (error) {
    console.error('Get SEO settings error:', error);
    res.status(500).json({ success: false, message: 'Lỗi server khi lấy SEO settings' });
  }
};

export const createSeoSetting = async (req, res) => {
  try {
  const { page, title, meta_description, meta_keywords, meta_image } = req.body;
  const seo = await Seo.create({ page, title, meta_description, meta_keywords, meta_image });
  res.status(201).json({ success: true, message: 'Tạo SEO setting thành công', data: seo });
  } catch (error) {
    console.error('Create SEO setting error:', error);
    res.status(500).json({ success: false, message: 'Lỗi server khi tạo SEO setting' });
  }
};

export const updateSeoSetting = async (req, res) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: 'id SEO setting không hợp lệ' });
    }

    const { page, title, meta_description, meta_keywords, meta_image } = req.body;
    const seo = await Seo.findByPk(id);
    if (!seo) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy SEO setting' });
    }
    await seo.update({ page, title, meta_description, meta_keywords, meta_image });
    res.json({ success: true, message: 'Cập nhật SEO setting thành công', data: seo });
  } catch (error) {
    console.error('Update SEO setting error:', error);
    res.status(500).json({ success: false, message: 'Lỗi server khi cập nhật SEO setting' });
  }
};

export const deleteSeoSetting = async (req, res) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: 'id SEO setting không hợp lệ' });
    }

    const seo = await Seo.findByPk(id);
    if (!seo) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy SEO setting' });
    }
    await seo.destroy();
    res.json({ success: true, message: 'Đã xóa SEO setting' });
  } catch (error) {
    console.error('Delete SEO setting error:', error);
    res.status(500).json({ success: false, message: 'Lỗi server khi xóa SEO setting' });
  }
};
