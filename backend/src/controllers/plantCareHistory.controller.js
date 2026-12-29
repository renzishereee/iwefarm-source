import { PlantCareHistory, Product, Beds } from '../models/index.js';
import Common from '../helpers/Common.js';
import {
  careHistoryCreatorInclude,
  getCareHistoriesForBed,
  getCareHistoriesForProduct,
  serializeCareHistory,
} from '../services/PlantCareHistoryService.js';

const MANAGER_ROLES = ['admin', 'staff', 'manager'];

const hasGlobalCarePermission = (user) => MANAGER_ROLES.includes(user?.role);

const parsePositiveId = (value) => {
  const parsed = Number.parseInt(value, 10);
  return Number.isNaN(parsed) || parsed <= 0 ? null : parsed;
};

const parseDateInput = (value) => {
  if (!value) return new Date();
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

const parseImagesInput = (images) => {
  if (!images) return [];
  if (Array.isArray(images)) return images.map((image) => String(image).trim()).filter(Boolean);
  if (typeof images === 'string') {
    try {
      const parsed = JSON.parse(images);
      if (Array.isArray(parsed)) return parsed.map((image) => String(image).trim()).filter(Boolean);
      if (typeof parsed === 'string') return [parsed.trim()].filter(Boolean);
    } catch (error) {
      return images.split(',').map((image) => image.trim()).filter(Boolean);
    }
  }
  return [];
};

const buildImageList = async (req) => {
  const bodyImages = parseImagesInput(req.body.images);
  if (!req.files || req.files.length === 0) return bodyImages;

  const uploadedImages = await Common.uploadMultipleImagesToCloudinary(req.files);
  return [...uploadedImages, ...bodyImages];
};

const canManageBed = (bed, user) => {
  if (!bed || !user) return false;
  if (hasGlobalCarePermission(user)) return true;
  return user.role === 'provider' && Number(bed.user_id) === Number(user.id);
};

const loadBedForProduct = async (product) => {
  if (!product?.bed_id) return null;
  return Beds.findByPk(product.bed_id);
};

const canManageProduct = async (product, user) => {
  if (!product || !user) return false;
  if (hasGlobalCarePermission(user)) return true;
  if (user.role !== 'provider') return false;
  if (Number(product.user_id) === Number(user.id)) return true;

  const bed = await loadBedForProduct(product);
  return canManageBed(bed, user);
};

const canViewProductHistory = async (product, user) => {
  if (!product || !user) return false;
  if (Number(product.user_id) === Number(user.id)) return true;
  return canManageProduct(product, user);
};

const canManageHistory = async (history, user) => {
  if (!history || !user) return false;
  if (hasGlobalCarePermission(user)) return true;

  if (history.scope === 'product' && history.product_id) {
    const product = await Product.findByPk(history.product_id);
    return canManageProduct(product, user);
  }

  if (history.bed_id) {
    const bed = await Beds.findByPk(history.bed_id);
    return canManageBed(bed, user);
  }

  return false;
};

export const getProductCareHistories = async (req, res) => {
  try {
    const productId = parsePositiveId(req.params.productId);
    if (!productId) {
      return res.status(400).json({ success: false, message: 'ID cây không hợp lệ' });
    }

    const product = await Product.findByPk(productId);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy cây' });
    }

    if (!(await canViewProductHistory(product, req.user))) {
      return res.status(403).json({ success: false, message: 'Bạn không có quyền xem lịch sử chăm sóc cây này' });
    }

    const histories = await getCareHistoriesForProduct(product, { limit: req.query.limit });
    return res.json({ success: true, data: histories });
  } catch (error) {
    console.error('Get product care histories error:', error);
    return res.status(500).json({ success: false, message: 'Lỗi server khi lấy lịch sử chăm sóc cây' });
  }
};

export const getBedCareHistories = async (req, res) => {
  try {
    const bedId = parsePositiveId(req.params.bedId);
    if (!bedId) {
      return res.status(400).json({ success: false, message: 'ID luống không hợp lệ' });
    }

    const bed = await Beds.findByPk(bedId);
    if (!bed) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy luống' });
    }

    if (!canManageBed(bed, req.user)) {
      return res.status(403).json({ success: false, message: 'Bạn không có quyền xem lịch sử chăm sóc luống này' });
    }

    const histories = await getCareHistoriesForBed(bedId, { limit: req.query.limit });
    return res.json({ success: true, data: histories });
  } catch (error) {
    console.error('Get bed care histories error:', error);
    return res.status(500).json({ success: false, message: 'Lỗi server khi lấy lịch sử chăm sóc luống' });
  }
};

export const createCareHistory = async (req, res) => {
  try {
    const scope = req.body.scope === 'product' ? 'product' : 'bed';
    const title = String(req.body.title || '').trim();
    const careDate = parseDateInput(req.body.care_date);

    if (!title) {
      return res.status(400).json({ success: false, message: 'Vui lòng nhập tiêu đề chăm sóc' });
    }

    if (!careDate) {
      return res.status(400).json({ success: false, message: 'Ngày chăm sóc không hợp lệ' });
    }

    let product = null;
    let bed = null;
    let productId = null;
    let bedId = null;

    if (scope === 'product') {
      productId = parsePositiveId(req.body.product_id);
      if (!productId) {
        return res.status(400).json({ success: false, message: 'Vui lòng chọn cây cần cập nhật riêng' });
      }

      product = await Product.findByPk(productId);
      if (!product) {
        return res.status(404).json({ success: false, message: 'Không tìm thấy cây' });
      }

      if (!(await canManageProduct(product, req.user))) {
        return res.status(403).json({ success: false, message: 'Bạn không có quyền cập nhật lịch sử chăm sóc cây này' });
      }

      bedId = product.bed_id || parsePositiveId(req.body.bed_id);
    } else {
      bedId = parsePositiveId(req.body.bed_id);
      if (!bedId) {
        return res.status(400).json({ success: false, message: 'Vui lòng chọn luống cần cập nhật lịch sử chung' });
      }

      bed = await Beds.findByPk(bedId);
      if (!bed) {
        return res.status(404).json({ success: false, message: 'Không tìm thấy luống' });
      }

      if (!canManageBed(bed, req.user)) {
        return res.status(403).json({ success: false, message: 'Bạn không có quyền cập nhật lịch sử chăm sóc luống này' });
      }
    }

    const images = await buildImageList(req);
    const history = await PlantCareHistory.create({
      scope,
      bed_id: bedId,
      product_id: productId,
      created_by: req.user?.id || null,
      title,
      description: req.body.description || null,
      care_date: careDate,
      status: req.body.status || null,
      note: req.body.note || null,
      images,
      created_at: new Date(),
      updated_at: new Date(),
    });

    const created = await PlantCareHistory.findByPk(history.id, {
      include: [careHistoryCreatorInclude],
    });

    return res.status(201).json({
      success: true,
      message: 'Thêm lịch sử chăm sóc thành công',
      data: serializeCareHistory(created),
    });
  } catch (error) {
    console.error('Create care history error:', error);
    return res.status(500).json({ success: false, message: 'Lỗi server khi thêm lịch sử chăm sóc' });
  }
};

export const updateCareHistory = async (req, res) => {
  try {
    const historyId = parsePositiveId(req.params.id);
    if (!historyId) {
      return res.status(400).json({ success: false, message: 'ID lịch sử không hợp lệ' });
    }

    const history = await PlantCareHistory.findByPk(historyId);
    if (!history) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy lịch sử chăm sóc' });
    }

    if (!(await canManageHistory(history, req.user))) {
      return res.status(403).json({ success: false, message: 'Bạn không có quyền cập nhật lịch sử chăm sóc này' });
    }

    const updateData = {};
    if (req.body.title !== undefined) {
      const title = String(req.body.title || '').trim();
      if (!title) return res.status(400).json({ success: false, message: 'Vui lòng nhập tiêu đề chăm sóc' });
      updateData.title = title;
    }
    if (req.body.description !== undefined) updateData.description = req.body.description || null;
    if (req.body.status !== undefined) updateData.status = req.body.status || null;
    if (req.body.note !== undefined) updateData.note = req.body.note || null;
    if (req.body.care_date !== undefined) {
      const careDate = parseDateInput(req.body.care_date);
      if (!careDate) return res.status(400).json({ success: false, message: 'Ngày chăm sóc không hợp lệ' });
      updateData.care_date = careDate;
    }
    if (req.body.images !== undefined || (req.files && req.files.length > 0)) {
      updateData.images = await buildImageList(req);
    }
    updateData.updated_at = new Date();

    await history.update(updateData);

    const updated = await PlantCareHistory.findByPk(history.id, {
      include: [careHistoryCreatorInclude],
    });

    return res.json({
      success: true,
      message: 'Cập nhật lịch sử chăm sóc thành công',
      data: serializeCareHistory(updated),
    });
  } catch (error) {
    console.error('Update care history error:', error);
    return res.status(500).json({ success: false, message: 'Lỗi server khi cập nhật lịch sử chăm sóc' });
  }
};

export const deleteCareHistory = async (req, res) => {
  try {
    const historyId = parsePositiveId(req.params.id);
    if (!historyId) {
      return res.status(400).json({ success: false, message: 'ID lịch sử không hợp lệ' });
    }

    const history = await PlantCareHistory.findByPk(historyId);
    if (!history) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy lịch sử chăm sóc' });
    }

    if (!(await canManageHistory(history, req.user))) {
      return res.status(403).json({ success: false, message: 'Bạn không có quyền xóa lịch sử chăm sóc này' });
    }

    await history.destroy();
    return res.json({ success: true, message: 'Xóa lịch sử chăm sóc thành công' });
  } catch (error) {
    console.error('Delete care history error:', error);
    return res.status(500).json({ success: false, message: 'Lỗi server khi xóa lịch sử chăm sóc' });
  }
};
