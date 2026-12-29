import { Category } from "../models/index.js";
import { Op } from "sequelize";
import Common from "../helpers/Common.js";

const parsePositiveInt = (value, fallback = null) => {
  const number = Number(value);
  return Number.isInteger(number) && number > 0 ? number : fallback;
};

const CATEGORY_TYPES = ['blog', 'product'];

const parseBooleanInput = (value, fallback = true) => {
  if (value === undefined || value === null || value === '') return fallback;
  if (typeof value === 'boolean') return value;
  const normalized = String(value).trim().toLowerCase();
  if (['true', '1', 'yes', 'on'].includes(normalized)) return true;
  if (['false', '0', 'no', 'off'].includes(normalized)) return false;
  return null;
};

const parseCategoryType = (value, fallback = 'product') => {
  const normalized = value === undefined || value === null || value === ''
    ? fallback
    : String(value).trim();
  return CATEGORY_TYPES.includes(normalized) ? normalized : null;
};

export const getCategories = async (req, res) => {
  try {
    const { page = 1, limit = 10, search, type, is_active } = req.query;
    const parsedPage = parsePositiveInt(page, 1);
    const parsedLimit = Math.min(parsePositiveInt(limit, 10), 100);
    const offset = (parsedPage - 1) * parsedLimit;

    const whereClause = {};

    if (search) {
      whereClause[Op.or] = [
        { name: { [Op.like]: `%${search}%` } },
      ];
    }

    if (type) {
      whereClause.type = type;
    }

    if (is_active !== undefined) {
      whereClause.is_active = is_active === 'true';
    }

    const { count, rows } = await Category.findAndCountAll({
      where: whereClause,
      limit: parsedLimit,
      offset,
      order: [["name", "ASC"]],
    });

    res.json({
      success: true,
      data: {
        categories: rows,
        pagination: {
          currentPage: parsedPage,
          totalPages: Math.ceil(count / parsedLimit),
          totalItems: count,
          itemsPerPage: parsedLimit,
        },
      },
    });
  } catch (error) {
    console.error("Get categories error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi lấy danh sách danh mục",
    });
  }
};

export const getCategoriesWithProducts = async (req, res) => {
  try {
    const categories = await Category.findAll({
      where: {
        '$products.id$': { [Op.ne]: null }
      },
      include: [
        {
          model: Category.associations.products?.target,
          attributes: ['id'],
          through: { attributes: [] }
        }
      ],
      group: ['Category.id'],
      order: [['name', 'ASC']]
    });
    res.json({
      success: true,
      data: categories
    });
  }
  catch (error) {
    console.error("Get categories with products error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi lấy danh sách danh mục có sản phẩm",
    });
  }
};


export const getCategoryById = async (req, res) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: "ID danh mục không hợp lệ" });
    }

    const category = await Category.findByPk(id);

    if (!category) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy danh mục",
      });
    }

    res.json({
      success: true,
      data: category,
    });
  } catch (error) {
    console.error("Get category by ID error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi lấy thông tin danh mục",
    });
  }
};

export const createCategory = async (req, res) => {
  try {
    const { name, name_en, is_active = true, type = 'product' } = req.body;
    const normalizedName = typeof name === 'string' ? name.trim() : '';
    const normalizedNameEn = typeof name_en === 'string' ? name_en.trim() : '';
    const normalizedType = parseCategoryType(type);
    const normalizedIsActive = parseBooleanInput(is_active, true);

    if (!normalizedName) {
      return res.status(400).json({
        success: false,
        message: "Tên danh mục là bắt buộc",
      });
    }
    if (!normalizedType) {
      return res.status(400).json({ success: false, message: "Loại danh mục không hợp lệ" });
    }
    if (normalizedIsActive === null) {
      return res.status(400).json({ success: false, message: "Trạng thái danh mục không hợp lệ" });
    }

    let imageUrl = null;
    if (req.file) {
      try {
        const result = await Common.uploadImageToCloudinary(req.file);
        imageUrl = result.secure_url;
      } catch (uploadError) {
        console.error("Image upload error:", uploadError);
        return res.status(500).json({
          success: false,
          message: "Lỗi khi upload ảnh danh mục",
        });
      }
    }

    const categoryData = {
      name: normalizedName,
      name_en: normalizedNameEn || null,
      image_url: imageUrl,
      is_active: normalizedIsActive,
      type: normalizedType
    };

    const category = await Category.create(categoryData);

    res.status(201).json({
      success: true,
      message: "Tạo danh mục thành công",
      data: category,
    });
  } catch (error) {
    console.error("Create category error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi tạo danh mục",
    });
  }
};

export const updateCategory = async (req, res) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: "ID danh mục không hợp lệ" });
    }
    const { name, name_en, is_active, type } = req.body;
    const normalizedName = name === undefined ? undefined : (typeof name === 'string' ? name.trim() : '');
    const normalizedNameEn = name_en === undefined ? undefined : (typeof name_en === 'string' ? name_en.trim() : '');
    const normalizedType = type === undefined ? undefined : parseCategoryType(type, null);
    const normalizedIsActive = is_active === undefined ? undefined : parseBooleanInput(is_active, null);

    if (normalizedName !== undefined && !normalizedName) {
      return res.status(400).json({ success: false, message: "Tên danh mục là bắt buộc" });
    }
    if (normalizedType === null) {
      return res.status(400).json({ success: false, message: "Loại danh mục không hợp lệ" });
    }
    if (normalizedIsActive === null) {
      return res.status(400).json({ success: false, message: "Trạng thái danh mục không hợp lệ" });
    }

    const category = await Category.findByPk(id);
    if (!category) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy danh mục",
      });
    }

    let imageUrl = category.image_url;
    if (req.file) {
      try {
        const result = await Common.uploadImageToCloudinary(req.file);
        imageUrl = result.secure_url;
      } catch (uploadError) {
        console.error("Image upload error:", uploadError);
        return res.status(500).json({
          success: false,
          message: "Lỗi khi upload ảnh danh mục",
        });
      }
    }

    const updateData = {};
    if (normalizedName !== undefined) updateData.name = normalizedName;
    if (normalizedNameEn !== undefined) updateData.name_en = normalizedNameEn || null;
    if (imageUrl !== undefined) updateData.image_url = imageUrl;
    if (normalizedIsActive !== undefined) updateData.is_active = normalizedIsActive;
    if (normalizedType !== undefined) updateData.type = normalizedType;

    await category.update(updateData);

    res.json({
      success: true,
      message: "Cập nhật danh mục thành công",
      data: category,
    });
  } catch (error) {
    console.error("Update category error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi cập nhật danh mục",
    });
  }
};

export const deleteCategory = async (req, res) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: "ID danh mục không hợp lệ" });
    }

    const category = await Category.findByPk(id);
    if (!category) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy danh mục",
      });
    }

    await category.destroy();

    res.json({
      success: true,
      message: "Xóa danh mục thành công",
    });
  } catch (error) {
    console.error("Delete category error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi xóa danh mục",
    });
  }
};
