import { ShippingFee } from "../models/index.js";
import { Op } from "sequelize";

const parseNonNegativeNumber = (value) => {
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? number : null;
};

const parsePositiveInt = (value, fallback = null) => {
  const number = Number(value);
  return Number.isInteger(number) && number > 0 ? number : fallback;
};

const parsePagination = (query) => {
  const page = parsePositiveInt(query.page, 1);
  const limit = Math.min(parsePositiveInt(query.limit, 10), 100);
  return { page, limit };
};

export const getShippingFees = async (req, res) => {
  try {
    const { search } = req.query;
    const { page, limit } = parsePagination(req.query);
    const offset = (page - 1) * limit;

    const whereClause = { };

    if (search) {
      whereClause.name = { [Op.like]: `%${search}%` };
    }

    const { count, rows } = await ShippingFee.findAndCountAll({
      where: whereClause,
      limit,
      offset,
      order: [["id", "DESC"]],
    });

    res.json({
      success: true,
      data: {
        shippingFees: rows,
        pagination: {
          currentPage: page,
          totalPages: Math.ceil(count / limit),
          totalItems: count,
          itemsPerPage: limit,
        },
      },
    });
  } catch (error) {
    console.error("Get shipping fees error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi lấy danh sách phí vận chuyển",
    });
  }
};

export const getShippingFeeById = async (req, res) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({
        success: false,
        message: "id phí vận chuyển không hợp lệ",
      });
    }

    const shippingFee = await ShippingFee.findOne({ where: { id } });

    if (!shippingFee) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy phí vận chuyển",
      });
    }

    res.json({
      success: true,
      data: shippingFee,
    });
  } catch (error) {
    console.error("Get shipping fee by ID error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi lấy thông tin phí vận chuyển",
    });
  }
};

export const createShippingFee = async (req, res) => {
  try {
    const { name, name_en, duration, duration_en, price } = req.body;

    if (!name || !duration || !price) {
      return res.status(400).json({
        success: false,
        message: "Tên, thời gian và giá vận chuyển là bắt buộc",
      });
    }

    const parsedPrice = parseNonNegativeNumber(price);

    if (parsedPrice === null) {
      return res.status(400).json({
        success: false,
        message: "Giá vận chuyển phải là số dương",
      });
    }

    const shippingFeeData = {
      name,
      name_en: name_en || null,
      duration,
      duration_en: duration_en || null,
      price: parsedPrice,
      is_active: true,
    };

    const shippingFee = await ShippingFee.create(shippingFeeData);

    res.status(201).json({
      success: true,
      message: "Tạo phí vận chuyển thành công",
      data: shippingFee,
    });
  } catch (error) {
    console.error("Create shipping fee error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi tạo phí vận chuyển",
    });
  }
};

export const updateShippingFee = async (req, res) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({
        success: false,
        message: "id phí vận chuyển không hợp lệ",
      });
    }

    const { name, name_en, duration, duration_en, price, is_active } = req.body;

    const shippingFee = await ShippingFee.findByPk(id);
    if (!shippingFee) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy phí vận chuyển",
      });
    }

    const parsedPrice = price !== undefined ? parseNonNegativeNumber(price) : null;
    if (price !== undefined && parsedPrice === null) {
      return res.status(400).json({
        success: false,
        message: "Giá vận chuyển phải là số dương",
      });
    }

    const updateData = {};
    if (name !== undefined) updateData.name = name;
    if (name_en !== undefined) updateData.name_en = name_en || null;
    if (duration !== undefined) updateData.duration = duration;
    if (duration_en !== undefined) updateData.duration_en = duration_en || null;
    if (price !== undefined) updateData.price = parsedPrice;
    if (is_active !== undefined) updateData.is_active = is_active;
    updateData.updated_at = new Date();

    await shippingFee.update(updateData);

    res.json({
      success: true,
      message: "Cập nhật phí vận chuyển thành công",
      data: shippingFee,
    });
  } catch (error) {
    console.error("Update shipping fee error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi cập nhật phí vận chuyển",
    });
  }
};

export const deleteShippingFee = async (req, res) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({
        success: false,
        message: "id phí vận chuyển không hợp lệ",
      });
    }

    const shippingFee = await ShippingFee.findByPk(id);
    if (!shippingFee) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy phí vận chuyển",
      });
    }

    await shippingFee.destroy();

    res.json({
      success: true,
      message: "Xóa phí vận chuyển thành công",
    });
  } catch (error) {
    console.error("Delete shipping fee error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi xóa phí vận chuyển",
    });
  }
};

export const getActiveShippingFees = async (req, res) => {
  try {
    const shippingFees = await ShippingFee.findAll({
      where: { is_active: true },
      order: [["price", "ASC"]],
    });

    res.json({
      success: true,
      data: shippingFees,
    });
  } catch (error) {
    console.error("Get active shipping fees error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi lấy danh sách phí vận chuyển hoạt động",
    });
  }
};
