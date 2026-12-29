import { Setting } from '../models/Setting.js';
import Common from "../helpers/Common.js";

const parsePositiveInt = (value, fallback = null) => {
  const number = Number(value);
  return Number.isInteger(number) && number > 0 ? number : fallback;
};

export const getSettings = async (req, res) => {
  try {
    let { page = 1, limit = 10 } = req.query;
    page = parsePositiveInt(page, 1);
    limit = Math.min(parsePositiveInt(limit, 10), 100);
    const offset = (page - 1) * limit;

    const { count, rows } = await Setting.findAndCountAll({
      limit,
      offset,
      order: [["key", "ASC"]],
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
    console.error('Get settings error:', error);
    res.status(500).json({ success: false, message: 'Lỗi server khi lấy danh sách setting' });
  }
};

export const getSettingsByPublic = async (req, res) => {
  try {
   
    const { rows } = await Setting.findAndCountAll({
      where: { is_public: true },
      order: [["key", "ASC"]],
    });

    res.json({
      success: true,
      data: rows,
    });
  } catch (error) {
    console.error('Get settings error:', error);
    res.status(500).json({ success: false, message: 'Lỗi server khi lấy danh sách setting' });
  }
};

export const createSetting = async (req, res) => {
  try {
    const { key, value, description, is_public, type } = req.body;
    const setting = await Setting.create({ key, value, description, is_public, type });
    res.status(201).json({ success: true, message: 'Tạo setting thành công', data: setting });
  } catch (error) {
    console.error('Create setting error:', error);
    res.status(500).json({ success: false, message: 'Lỗi server khi tạo setting' });
  }
};

export const updateSetting = async (req, res) => {
  try {
    const id = req.params.id;
    if (!id) {
      return res.status(400).json({ success: false, message: 'ID setting không hợp lệ' });
    }

    const { value, description, is_public ,type} = req.body;
    const setting = await Setting.findByPk(id);
    if (!setting) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy setting' });
    }
    let newValue = value;
    if (setting.type === 'image') {
      let imageUrl = null;
      if (req.file) {
        const result = await Common.uploadImageToCloudinary(req.file);
        imageUrl = result.secure_url || result.url;
      } else if (req.files && req.files.length > 0) {
        const results = await Common.uploadMultipleImagesToCloudinary(req.files);
        if (Array.isArray(results) && results.length > 0) {
          imageUrl = results[0].secure_url || results[0].url;
        }
      } else if (typeof value === 'string' && value.startsWith('http')) {
        imageUrl = value;
      }
      if (imageUrl) newValue = imageUrl;
    }
    if (typeof newValue !== 'string') {
      try {
        newValue = JSON.stringify(newValue);
      } catch (e) {
        newValue = String(newValue);
      }
    }
    const updatePayload = { value: newValue, description, is_public, type };
    Object.keys(updatePayload).forEach((key) => updatePayload[key] === undefined && delete updatePayload[key]);
    await setting.update(updatePayload);
    res.json({ success: true, message: 'Cập nhật setting thành công', data: setting });
  } catch (error) {
    console.error('Update setting error:', error);
    res.status(500).json({ success: false, message: 'Lỗi server khi cập nhật setting' });
  }
};

export const deleteSetting = async (req, res) => {
  try {
    const id = req.params.id;
    if (!id) {
      return res.status(400).json({ success: false, message: 'ID setting không hợp lệ' });
    }

    const setting = await Setting.findByPk(id);
    if (!setting) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy setting' });
    }
    await setting.destroy();
    res.json({ success: true, message: 'Xóa setting thành công' });
  } catch (error) {
    console.error('Delete setting error:', error);
    res.status(500).json({ success: false, message: 'Lỗi server khi xóa setting' });
  }
};
