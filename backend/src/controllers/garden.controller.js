import Common from "../helpers/Common.js";
import { Garden, Beds, Cell, Product, OrderItem,ProductTransfer } from "../models/index.js";
import { Op } from "sequelize";

const parsePositiveInt = (value, fallback = null) => {
  const number = Number(value);
  return Number.isInteger(number) && number > 0 ? number : fallback;
};

const parsePagination = (query, defaultLimit = 10) => {
  const page = parsePositiveInt(query.page, 1);
  const limit = Math.min(parsePositiveInt(query.limit, defaultLimit), 100);
  return { page, limit, offset: (page - 1) * limit };
};

export const getGardens = async (req, res) => {
  try {
    const { search, user_id } = req.query;
    const { page, limit, offset } = parsePagination(req.query);
    const userId = user_id ? parsePositiveInt(user_id) : null;

    if (user_id && !userId) {
      return res.status(400).json({ success: false, message: "user_id không hợp lệ" });
    }

    const whereClause = {};

    if (search) {
      whereClause[Op.or] = [
        { name: { [Op.like]: `%${search}%` } },
        { location: { [Op.like]: `%${search}%` } },
        { description: { [Op.like]: `%${search}%` } },
      ];
    }

    if (userId) {
      whereClause.user_id = userId;
    }

    const { count, rows } = await Garden.findAndCountAll({
      where: whereClause,
      
      limit,
      offset,
      order: [["created_at", "DESC"]],
    });

    res.json({
      success: true,
      data: {
        gardens: rows,
        pagination: {
          currentPage: page,
          totalPages: Math.ceil(count / limit),
          totalItems: count,
          itemsPerPage: limit,
        },
      },
    });
  } catch (error) {
    console.error("Get gardens error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi lấy danh sách vườn",
    });
  }
};

export const getGardensByProvider = async (req, res) => {
  try {
    const { search } = req.query;
    const { page, limit, offset } = parsePagination(req.query);
    const whereClause = { user_id: req.user.id };

    if (search) {
      whereClause[Op.or] = [
        { name: { [Op.like]: `%${search}%` } },
        { location: { [Op.like]: `%${search}%` } },
        { description: { [Op.like]: `%${search}%` } },
      ];
    }

    const { count, rows } = await Garden.findAndCountAll({
      where: whereClause,
      limit,
      offset,
      order: [["created_at", "DESC"]],
    });

    res.json({
      success: true,
      data: {
        gardens: rows,
        pagination: {
          currentPage: page,
          totalPages: Math.ceil(count / limit),
          totalItems: count,
          itemsPerPage: limit,
        },
      },
    });
  } catch (error) {
    console.error("Get gardens by provider error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi lấy danh sách vườn của nhà cung cấp",
    });
  }
};

export const getOneGardenByProvider = async (req, res) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: "id vườn không hợp lệ" });
    }

    const whereClause = { id, user_id: req.user.id };

    const garden = await Garden.findOne({ where: whereClause });

    if (!garden) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy vườn",
      });
    }

    res.json({
      success: true,
      data: garden,
    });
  } catch (error) {
    console.error("Get garden by ID error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi lấy thông tin vườn",
    });
  }
}

export const getGardenById = async (req, res) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: "id vườn không hợp lệ" });
    }

    const garden = await Garden.findByPk(id, {
    });

    if (!garden) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy vườn",
      });
    }

    res.json({
      success: true,
      data: garden,
    });
  } catch (error) {
    console.error("Get garden by ID error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi lấy thông tin vườn",
    });
  }
};



export const createGarden = async (req, res) => {
  try {
    const { name, location, description, user_id } = req.body;

    if (!name) {
      return res.status(400).json({
        success: false,
        message: "Tên vườn là bắt buộc",
      });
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
          message: "Lỗi khi upload ảnh vườn",
        });
      }
    }

    const gardenData = {
      name,
      location,
      description,
      image_url: imageUrl,
      user_id: user_id || req.user?.id
    };

    const garden = await Garden.create(gardenData);

    res.status(201).json({
      success: true,
      message: "Tạo vườn thành công",
      data: garden,
    });
  } catch (error) {
    console.error("Create garden error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi tạo vườn",
    });
  }
};

export const updateGarden = async (req, res) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: "id vườn không hợp lệ" });
    }

    const { name, location, description } = req.body;

    const garden = await Garden.findByPk(id);
    if (!garden) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy vườn",
      });
    }

    let imageUrl = garden.image_url;
    if (req.file) {
      try {
        const result = await Common.uploadImageToCloudinary(req.file);
        imageUrl = result.secure_url;
      } catch (uploadError) {
        console.error("Image upload error:", uploadError);
        return res.status(500).json({
          success: false,
          message: "Lỗi khi upload ảnh vườn",
        });
      }
    }

    const updateData = {};
    if (name !== undefined) updateData.name = name;
    if (location !== undefined) updateData.location = location;
    if (description !== undefined) updateData.description = description;
    if (req.file) updateData.image_url = imageUrl;
    updateData.updated_at = new Date();

    await garden.update(updateData);

    res.json({
      success: true,
      message: "Cập nhật vườn thành công",
      data: garden,
    });
  } catch (error) {
    console.error("Update garden error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi cập nhật vườn",
    });
  }
};

export const deleteGarden = async (req, res) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: "id vườn không hợp lệ" });
    }

    const garden = await Garden.findByPk(id);
    if (!garden) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy vườn",
      });
    }

    const bedsInGarden = await Beds.findAll({ where: { garden_id: garden.id }, attributes: ['id'] });
    const bedIds = bedsInGarden.map(b => b.id);

    let productIds = [];
    if (bedIds.length > 0) {
      const products = await Product.findAll({ where: { bed_id: { [Op.in]: bedIds } }, attributes: ['id'] });
      productIds = products.map(p => p.id);
    }

    if (productIds.length > 0) {
      const hasOrderItems = await OrderItem.count({ where: { product_id: { [Op.in]: productIds } } });
      if (hasOrderItems > 0) {
        return res.status(400).json({
          success: false,
          message: "Không thể xóa vườn vì có sản phẩm thuộc vườn đã phát sinh giao dịch",
        });
      }
      const hasTransfers = await ProductTransfer.count({
        where: { product_id: { [Op.in]: productIds } }
      });
      if (hasTransfers > 0) {
        return res.status(400).json({
          success: false,
          message: "Không thể xóa vườn vì có sản phẩm thuộc vườn đã chuyển nhượng",
        });
      }
      await Product.destroy({ where: { bed_id: { [Op.in]: bedIds } } });
    }

    if (bedIds.length > 0) {
      await Cell.destroy({ where: { bed_id: { [Op.in]: bedIds } } });
    }

    if (bedIds.length > 0) {
      await Beds.destroy({ where: { garden_id: garden.id } });
    }

    await garden.destroy();

    res.json({
      success: true,
      message: "Xóa vườn thành công",
    });
  } catch (error) {
    console.error("Delete garden error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi xóa vườn",
    });
  }
};
