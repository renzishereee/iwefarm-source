import { Op } from 'sequelize';
import { Banner } from '../models/Banner.js';
import Common from '../helpers/Common.js';

const parsePositiveInt = (value, fallback = null) => {
  const number = Number(value);
  return Number.isInteger(number) && number > 0 ? number : fallback;
};

const parsePagination = (query) => {
  const page = parsePositiveInt(query.page, 1);
  const limit = Math.min(parsePositiveInt(query.limit, 10), 100);
  return { page, limit, offset: (page - 1) * limit };
};

const parseBooleanInput = (value, fallback = true) => {
  if (value === undefined || value === null || value === '') return fallback;
  if (typeof value === 'boolean') return value;
  const normalized = String(value).trim().toLowerCase();
  if (['true', '1', 'yes', 'on'].includes(normalized)) return true;
  if (['false', '0', 'no', 'off'].includes(normalized)) return false;
  return null;
};

const parseOptionalDate = (value) => {
  if (value === undefined) return undefined;
  if (value === null || value === '') return null;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? false : parsed;
};

const parseOptionalLink = (value) => {
  if (value === undefined) return undefined;
  if (value === null || String(value).trim() === '') return null;
  const link = String(value).trim();
  try {
    const url = new URL(link);
    return ['http:', 'https:', 'iwefarm:'].includes(url.protocol) ? link : false;
  } catch {
    return false;
  }
};

const paginationPayload = (page, limit, count) => ({
  currentPage: page,
  totalPages: Math.ceil(count / limit),
  totalItems: count,
  itemsPerPage: limit,
});

export const getActiveBanners = async (req, res) => {
  try {
    const { page, limit, offset } = parsePagination(req.query);
    const now = new Date();
    const { count, rows } = await Banner.findAndCountAll({
      where: {
        is_active: true,
        [Op.and]: [
          { [Op.or]: [{ start_at: null }, { start_at: { [Op.lte]: now } }] },
          { [Op.or]: [{ end_at: null }, { end_at: { [Op.gt]: now } }] },
        ],
      },
      limit,
      offset,
      order: [['sort_order', 'ASC'], ['id', 'DESC']],
    });

    return res.json({
      success: true,
      data: rows,
      pagination: paginationPayload(page, limit, count),
    });
  } catch (error) {
    console.error('Get active banners error:', error);
    return res.status(500).json({ success: false, message: 'Lỗi server khi lấy danh sách banner' });
  }
};

export const getAllBanners = async (req, res) => {
  try {
    const { page, limit, offset } = parsePagination(req.query);
    const { count, rows } = await Banner.findAndCountAll({
      limit,
      offset,
      order: [['sort_order', 'ASC'], ['id', 'DESC']],
    });

    return res.json({
      success: true,
      data: {
        banners: rows,
        pagination: paginationPayload(page, limit, count),
      },
    });
  } catch (error) {
    console.error('Get all banners error:', error);
    return res.status(500).json({ success: false, message: 'Lỗi server khi lấy danh sách banner' });
  }
};

export const deleteBanner = async (req, res) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: 'id banner không hợp lệ' });
    }

    const banner = await Banner.findByPk(id);
    if (!banner) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy banner' });
    }
    await banner.destroy();
    return res.json({ success: true, message: 'Xóa banner thành công' });
  } catch (error) {
    console.error('Delete banner error:', error);
    return res.status(500).json({ success: false, message: 'Lỗi server khi xóa banner' });
  }
};

export const createBanner = async (req, res) => {
  try {
    const { title, start_at, end_at, sort_order = 0 } = req.body;
    const normalizedTitle = typeof title === 'string' ? title.trim() : '';
    const link = parseOptionalLink(req.body.link);
    const startAt = parseOptionalDate(start_at);
    const endAt = parseOptionalDate(end_at);
    const isActive = parseBooleanInput(req.body.is_active ?? req.body.active, true);
    const sortOrder = Number(sort_order);

    if (!normalizedTitle) {
      return res.status(400).json({ success: false, message: 'Tiêu đề banner là bắt buộc' });
    }
    if (link === false) {
      return res.status(400).json({ success: false, message: 'Link banner không hợp lệ' });
    }
    if (startAt === false || endAt === false) {
      return res.status(400).json({ success: false, message: 'Thời gian hiển thị banner không hợp lệ' });
    }
    if (startAt && endAt && startAt >= endAt) {
      return res.status(400).json({ success: false, message: 'Thời gian kết thúc phải sau thời gian bắt đầu' });
    }
    if (isActive === null || !Number.isInteger(sortOrder) || sortOrder < 0) {
      return res.status(400).json({ success: false, message: 'Trạng thái hoặc thứ tự banner không hợp lệ' });
    }
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Ảnh banner là bắt buộc' });
    }

    let imageUrl;
    try {
      const result = await Common.uploadImageToCloudinary(req.file);
      imageUrl = result.secure_url;
    } catch (uploadError) {
      console.error('Image upload error:', uploadError);
      return res.status(500).json({ success: false, message: 'Lỗi khi upload ảnh banner' });
    }

    const banner = await Banner.create({
      title: normalizedTitle,
      link,
      image_url: imageUrl,
      start_at: startAt,
      end_at: endAt,
      sort_order: sortOrder,
      is_active: isActive,
    });
    return res.status(201).json({ success: true, message: 'Tạo banner thành công', data: banner });
  } catch (error) {
    console.error('Create banner error:', error);
    return res.status(500).json({ success: false, message: 'Lỗi server khi tạo banner' });
  }
};

export const updateBanner = async (req, res) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: 'id banner không hợp lệ' });
    }

    const banner = await Banner.findByPk(id);
    if (!banner) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy banner' });
    }

    const { title, start_at, end_at, sort_order } = req.body;
    const link = parseOptionalLink(req.body.link);
    const startAt = parseOptionalDate(start_at);
    const endAt = parseOptionalDate(end_at);
    const isActive = req.body.is_active === undefined && req.body.active === undefined
      ? undefined
      : parseBooleanInput(req.body.is_active ?? req.body.active, null);
    const sortOrder = sort_order === undefined ? undefined : Number(sort_order);

    if (link === false) {
      return res.status(400).json({ success: false, message: 'Link banner không hợp lệ' });
    }
    if (startAt === false || endAt === false) {
      return res.status(400).json({ success: false, message: 'Thời gian hiển thị banner không hợp lệ' });
    }
    if (isActive === null || (sortOrder !== undefined && (!Number.isInteger(sortOrder) || sortOrder < 0))) {
      return res.status(400).json({ success: false, message: 'Trạng thái hoặc thứ tự banner không hợp lệ' });
    }

    const nextStartAt = startAt === undefined ? banner.start_at : startAt;
    const nextEndAt = endAt === undefined ? banner.end_at : endAt;
    if (nextStartAt && nextEndAt && new Date(nextStartAt) >= new Date(nextEndAt)) {
      return res.status(400).json({ success: false, message: 'Thời gian kết thúc phải sau thời gian bắt đầu' });
    }

    const updateData = {};
    if (title !== undefined) {
      const normalizedTitle = String(title).trim();
      if (!normalizedTitle) {
        return res.status(400).json({ success: false, message: 'Tiêu đề banner là bắt buộc' });
      }
      updateData.title = normalizedTitle;
    }
    if (link !== undefined) updateData.link = link;
    if (startAt !== undefined) updateData.start_at = startAt;
    if (endAt !== undefined) updateData.end_at = endAt;
    if (sortOrder !== undefined) updateData.sort_order = sortOrder;
    if (isActive !== undefined) updateData.is_active = isActive;

    if (req.file) {
      try {
        const result = await Common.uploadImageToCloudinary(req.file);
        updateData.image_url = result.secure_url;
      } catch (uploadError) {
        console.error('Image upload error:', uploadError);
        return res.status(500).json({ success: false, message: 'Lỗi khi upload ảnh banner' });
      }
    }

    await banner.update(updateData);
    return res.json({ success: true, message: 'Cập nhật banner thành công', data: banner });
  } catch (error) {
    console.error('Update banner error:', error);
    return res.status(500).json({ success: false, message: 'Lỗi server khi cập nhật banner' });
  }
};
