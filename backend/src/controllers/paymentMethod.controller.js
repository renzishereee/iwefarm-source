import { PaymentMethod } from '../models/PaymentMethod.js';

const parsePositiveInt = (value, fallback = null) => {
  const raw = Array.isArray(value) ? value[0] : value;
  const number = Number(raw);
  return Number.isInteger(number) && number > 0 ? number : fallback;
};

const parsePagination = (query, defaultLimit = 10) => {
  const page = parsePositiveInt(query.page, 1);
  const limit = Math.min(parsePositiveInt(query.limit, defaultLimit), 100);
  return { page, limit, offset: (page - 1) * limit };
};

const parseBooleanInput = (value, fallback = false) => {
  if (value === undefined || value === null || value === '') return fallback;
  if (typeof value === 'boolean') return value;
  const normalized = String(value).trim().toLowerCase();
  if (['true', '1', 'yes', 'on'].includes(normalized)) return true;
  if (['false', '0', 'no', 'off'].includes(normalized)) return false;
  return null;
};

const normalizeRequiredString = (value) => typeof value === 'string' ? value.trim() : '';
const normalizeOptionalString = (value) => {
  if (value === undefined) return undefined;
  if (value === null || value === '') return null;
  return typeof value === 'string' ? value.trim() : '';
};

export const getPaymentMethods = async (req, res) => {
  try {
    const { page, limit, offset } = parsePagination(req.query, 10);

    const isAdmin = ["admin", "staff"].includes(String(req.user?.role || "").toLowerCase());
    const includeInactive = isAdmin || String(req.query.include_inactive || "") === "1";

    const { count, rows } = await PaymentMethod.findAndCountAll({
      where: includeInactive ? {} : { active: true },
      limit,
      offset,
      order: [["id", "ASC"]],
    });

    try {
      const pointIndex = rows.findIndex(r => r.code === 'point');
      if (pointIndex > 0) {
        const [pointItem] = rows.splice(pointIndex, 1);
        rows.unshift(pointItem);
      }
    } catch (e) {
      console.warn('Failed to reorder payment methods (point first):', e);
    }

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
    console.error('Get payment methods error:', error);
    res.status(500).json({ success: false, message: 'Lỗi server khi lấy phương thức thanh toán' });
  }
};

export const createPaymentMethod = async (req, res) => {
  try {
    const { name, name_en, code, image_url, active } = req.body;
    const normalizedName = normalizeRequiredString(name);
    const normalizedNameEn = normalizeOptionalString(name_en);
    const normalizedCode = normalizeRequiredString(code);
    const normalizedImageUrl = normalizeOptionalString(image_url);
    const normalizedActive = parseBooleanInput(active, false);

    if (!normalizedName || !normalizedCode) {
      return res.status(400).json({ success: false, message: 'Tên và mã phương thức thanh toán là bắt buộc' });
    }
    if (normalizedImageUrl === '') {
      return res.status(400).json({ success: false, message: 'Đường dẫn ảnh không hợp lệ' });
    }
    if (normalizedActive === null) {
      return res.status(400).json({ success: false, message: 'Trạng thái phương thức thanh toán không hợp lệ' });
    }

    const payment = await PaymentMethod.create({
      name: normalizedName,
      name_en: normalizedNameEn || null,
      code: normalizedCode,
      image_url: normalizedImageUrl,
      active: normalizedActive,
    });
    res.status(201).json({ success: true, message: 'Tạo phương thức thanh toán thành công', data: payment });
  } catch (error) {
    console.error('Create payment method error:', error);
    res.status(500).json({ success: false, message: 'Lỗi server khi tạo phương thức thanh toán' });
  }
};

export const updatePaymentMethod = async (req, res) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: 'ID phương thức thanh toán không hợp lệ' });
    }

    const { name, name_en, code, image_url, active } = req.body;
    const normalizedName = name === undefined ? undefined : normalizeRequiredString(name);
    const normalizedNameEn = name_en === undefined ? undefined : normalizeOptionalString(name_en);
    const normalizedCode = code === undefined ? undefined : normalizeRequiredString(code);
    const normalizedImageUrl = normalizeOptionalString(image_url);
    const normalizedActive = active === undefined ? undefined : parseBooleanInput(active, null);

    if (normalizedName !== undefined && !normalizedName) {
      return res.status(400).json({ success: false, message: 'Tên phương thức thanh toán là bắt buộc' });
    }
    if (normalizedCode !== undefined && !normalizedCode) {
      return res.status(400).json({ success: false, message: 'Mã phương thức thanh toán là bắt buộc' });
    }
    if (normalizedImageUrl === '') {
      return res.status(400).json({ success: false, message: 'Đường dẫn ảnh không hợp lệ' });
    }
    if (normalizedActive === null) {
      return res.status(400).json({ success: false, message: 'Trạng thái phương thức thanh toán không hợp lệ' });
    }

    const payment = await PaymentMethod.findByPk(id);
    if (!payment) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy phương thức thanh toán' });
    }
    const updateData = {};
    if (normalizedName !== undefined) updateData.name = normalizedName;
    if (normalizedNameEn !== undefined) updateData.name_en = normalizedNameEn || null;
    if (normalizedCode !== undefined) updateData.code = normalizedCode;
    if (normalizedImageUrl !== undefined) updateData.image_url = normalizedImageUrl;
    if (normalizedActive !== undefined) updateData.active = normalizedActive;

    await payment.update(updateData);
    res.json({ success: true, message: 'Cập nhật phương thức thanh toán thành công', data: payment });
  } catch (error) {
    console.error('Update payment method error:', error);
    res.status(500).json({ success: false, message: 'Lỗi server khi cập nhật phương thức thanh toán' });
  }
};

export const deletePaymentMethod = async (req, res) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: 'ID phương thức thanh toán không hợp lệ' });
    }

    const payment = await PaymentMethod.findByPk(id);
    if (!payment) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy phương thức thanh toán' });
    }
    await payment.destroy();
    res.json({ success: true, message: 'Xóa phương thức thanh toán thành công' });
  } catch (error) {
    console.error('Delete payment method error:', error);
    res.status(500).json({ success: false, message: 'Lỗi server khi xóa phương thức thanh toán' });
  }
};
