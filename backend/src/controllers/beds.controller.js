import { Beds, Cell, Product, User, OrderItem, ProductTransfer } from "../models/index.js";
import { Op } from "sequelize";
import Common from "../helpers/Common.js";
import { sequelize } from "../config/database.js";
import { createTreeProductsForBed } from "../services/ProductInventoryService.js";
import { hasPermission } from "../config/permissions.js";
import {
  getBedImageHistory,
  getCurrentImagesForBeds,
  syncBedImages,
} from "../services/BedImageService.js";

const canApproveProducts = (user) => user?.role === 'admin' || hasPermission(user, 'products.approve');

const canManageProductCommission = (user) =>
  user?.role === 'admin' ||
  hasPermission(user, 'products.manage_commission') ||
  hasPermission(user, 'commissions.manage');

const parseBooleanInput = (value, fallback = true) => {
  if (value === undefined || value === null || value === '') return fallback;
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return value === 1;
  const normalized = String(value).trim().toLowerCase();
  if (['true', '1', 'yes', 'on'].includes(normalized)) return true;
  if (['false', '0', 'no', 'off'].includes(normalized)) return false;
  return fallback;
};

const parsePositiveInt = (value, fallback = null) => {
  const number = Number(value);
  return Number.isInteger(number) && number > 0 ? number : fallback;
};

const parsePagination = (query, defaultLimit = 10) => {
  const page = parsePositiveInt(query.page, 1);
  const limit = Math.min(parsePositiveInt(query.limit, defaultLimit), 100);
  return { page, limit, offset: (page - 1) * limit };
};

const parseImageList = (value) => {
  if (value === undefined || value === null || value === '') return [];
  if (Array.isArray(value)) return value.map(String).map((item) => item.trim()).filter(Boolean);
  if (typeof value === 'object') {
    return Object.values(value).map(String).map((item) => item.trim()).filter(Boolean);
  }
  const text = String(value).trim();
  if (!text) return [];
  try {
    const parsed = JSON.parse(text);
    return parseImageList(parsed);
  } catch {
    return text.includes(',')
      ? text.split(',').map((item) => item.trim()).filter(Boolean)
      : [text];
  }
};

const getInitialApprovalFields = (user) => {
  if (canApproveProducts(user)) {
    return {
      approval_status: 'approved',
      approved_by: user.id,
      approved_at: new Date(),
      rejected_by: null,
      rejected_at: null,
      rejection_reason: null,
      is_active: true,
    };
  }

  return {
    approval_status: 'pending',
    approved_by: null,
    approved_at: null,
    rejected_by: null,
    rejected_at: null,
    rejection_reason: null,
    is_active: false,
  };
};

const getUpdateApprovalFields = (user) => {
  if (canApproveProducts(user)) return {};

  return {
    approval_status: 'pending',
    approved_by: null,
    approved_at: null,
    rejected_by: null,
    rejected_at: null,
    rejection_reason: null,
    is_active: false,
  };
};

const generateUniqueSlug = async (baseName, baseSlug, count) => {
  const removeVietnameseTones = (str) => {
    return str
      .replace(/à|á|ạ|ả|ã|â|ầ|ấ|ậ|ẩ|ẫ|ă|ằ|ắ|ặ|ẳ|ẵ/g, "a")
      .replace(/è|é|ẹ|ẻ|ẽ|ê|ề|ế|ệ|ể|ễ/g, "e")
      .replace(/ì|í|ị|ỉ|ĩ/g, "i")
      .replace(/ò|ó|ọ|ỏ|õ|ô|ồ|ố|ộ|ổ|ỗ|ơ|ờ|ớ|ợ|ở|ỡ/g, "o")
      .replace(/ù|ú|ụ|ủ|ũ|ư|ừ|ứ|ự|ử|ữ/g, "u")
      .replace(/ỳ|ý|ỵ|ỷ|ỹ/g, "y")
      .replace(/đ/g, "d")
      .replace(/À|Á|Ạ|Ả|Ã|Â|Ầ|Ấ|Ậ|Ẩ|Ẫ|Ă|Ằ|Ắ|Ặ|Ẳ|Ẵ/g, "A")
      .replace(/È|É|Ẹ|Ẻ|Ẽ|Ê|Ề|Ế|Ệ|Ể|Ễ/g, "E")
      .replace(/Ì|Í|Ị|Ỉ|Ĩ/g, "I")
      .replace(/Ò|Ó|Ọ|Ỏ|Õ|Ô|Ồ|Ố|Ộ|Ổ|Ỗ|Ơ|Ờ|Ớ|Ợ|Ở|Ỡ/g, "O")
      .replace(/Ù|Ú|Ụ|Ủ|Ũ|Ư|Ừ|Ứ|Ự|Ử|Ữ/g, "U")
      .replace(/Ỳ|Ý|Ỵ|Ỷ|Ỹ/g, "Y")
      .replace(/Đ/g, "D")
      .replace(/[^a-zA-Z0-9\s-]/g, "")
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-")
      .toLowerCase();
  };

  const normalizedBaseSlug = removeVietnameseTones(baseName);

  const existingProducts = await Product.findAll({
    where: {
      slug: { [Op.like]: `${normalizedBaseSlug}-%` }
    },
    attributes: ['slug']
  });
  let maxIndex = 0;
  const regex = new RegExp(`^${normalizedBaseSlug}-(\\d+)$`);
  existingProducts.forEach(p => {
    const match = p.slug.match(regex);
    if (match) {
      const num = parseInt(match[1]);
      if (num > maxIndex) maxIndex = num;
    }
  });
  const slugs = [];
  for (let i = 1; i <= count; i++) {
    slugs.push(`${normalizedBaseSlug}-${maxIndex + i}`);
  }
  return slugs;
};
export const getBeds = async (req, res) => {
  try {
    const { search, garden_id, status, is_visible } = req.query;
    const { page, limit, offset } = parsePagination(req.query);
    const gardenId = garden_id ? parsePositiveInt(garden_id) : null;

    if (garden_id && !gardenId) {
      return res.status(400).json({ success: false, message: "garden_id không hợp lệ" });
    }

    const whereClause = {};

    if (search) {
      whereClause.name = { [Op.like]: `%${search}%` };
    }

    if (gardenId) {
      whereClause.garden_id = gardenId;
    }

    if (status && status !== 'all') {
      whereClause.status = status;
    }

    whereClause.is_visible = is_visible !== undefined && is_visible !== 'all'
      ? parseBooleanInput(is_visible, true)
      : true;

    const { count, rows } = await Beds.findAndCountAll({
      where: whereClause,

      limit,
      offset,
      order: [["created_at", "DESC"]],
    });

    const cells = await Cell.findAll({
      where: { bed_id: rows.map((bed) => bed.id) },
    });

    const imageMap = await getCurrentImagesForBeds(rows.map((bed) => bed.id));
    const bedCells = rows.map(bed => {
      const bedCells = cells.filter(cell => cell.bed_id === bed.id);
      const images = imageMap.get(Number(bed.id)) || [];
      return {
        ...bed.toJSON(),
        images,
        cover_image: images[0] || null,
        cells: bedCells,
        total_cells: bedCells.length
      };
    });

    res.json({
      success: true,
      data: {
        beds: bedCells,
        pagination: {
          currentPage: page,
          totalPages: Math.ceil(count / limit),
          totalItems: count,
          itemsPerPage: limit,
        },
      },
    });
  } catch (error) {
    console.error("Get beds error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi lấy danh sách luống",
    });
  }
};

export const getBedById = async (req, res) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: "id luống không hợp lệ" });
    }

    const bed = await Beds.findByPk(id, {
    });

    if (!bed) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy luống",
      });
    }

    const cells = await Cell.findAll({
      where: { bed_id: bed.id },
    });
    const cellsWithProducts = await Promise.all(cells.map(async (cell) => {
      const products = await Product.findAll({
        where: { cell_id: cell.id, bed_id: bed.id },
        order: [["id", "ASC"]],
      });
      const productsWithUser = await Promise.all(products.map(async (product) => {
        let user_full_name = null;
        if (product.user_id) {
          const user = await User.findByPk(product.user_id, { attributes: ['full_name'] });
          user_full_name = user ? user.full_name : null;
        }
        return {
          ...product.toJSON(),
          user_full_name
        };
      }));
      return {
        ...cell.toJSON(),
        products: productsWithUser,
      };
    }));

    const bedProducts = await Product.findAll({ where: { bed_id: bed.id } });

    const soldCellsCount = await Product.count({
      where: { bed_id: bed.id, cell_id: { [Op.not]: null } }
    });

    const sold_cells = soldCellsCount;
    const unsold_cells = cells.length - sold_cells;

    const imageMap = await getCurrentImagesForBeds([bed.id]);
    const images = imageMap.get(Number(bed.id)) || [];
    const bedWithCells = {
      ...bed.toJSON(),
      images,
      cover_image: images[0] || null,
      cells: cellsWithProducts,
      total_cells: cells.length,
      products: bedProducts,
      sold_cells,
      unsold_cells
    };

    res.json({
      success: true,
      data: bedWithCells,
    });
  } catch (error) {
    console.error("Get bed by ID error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi lấy thông tin luống",
    });
  }
};

export const getBedImages = async (req, res) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: "id luống không hợp lệ" });
    }
    const bed = await Beds.findByPk(id, { attributes: ['id', 'name'] });
    if (!bed) {
      return res.status(404).json({ success: false, message: "Không tìm thấy luống" });
    }
    const images = await getBedImageHistory(id);
    return res.json({ success: true, data: { bed_id: id, bed_name: bed.name, ...images } });
  } catch (error) {
    console.error("Get bed images error:", error);
    return res.status(500).json({ success: false, message: "Lỗi server khi lấy ảnh luống" });
  }
};

export const updateBedImages = async (req, res) => {
  let transaction = null;
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: "id luống không hợp lệ" });
    }

    const where = { id };
    if (req.user.role === 'provider') where.user_id = req.user.id;
    const bed = await Beds.findOne({ where });
    if (!bed) {
      return res.status(404).json({ success: false, message: "Không tìm thấy luống hoặc bạn không có quyền cập nhật" });
    }

    const keptImages = parseImageList(req.body.keep_images ?? req.body.existing_images);
    let uploadedImages = [];
    if (req.files?.length) {
      uploadedImages = await Common.uploadMultipleImagesToCloudinary(req.files);
    }
    const finalImages = [...new Set([...keptImages, ...uploadedImages])];
    if (finalImages.length === 0) {
      return res.status(400).json({ success: false, message: "Luống phải có ít nhất một ảnh" });
    }

    transaction = await sequelize.transaction();
    const syncResult = await syncBedImages(id, finalImages, {
      userId: req.user.id,
      transaction,
    });
    await Product.update(
      { images: finalImages, updated_at: new Date() },
      { where: { bed_id: id, parent_product_id: null }, transaction }
    );
    await transaction.commit();
    transaction = null;

    const images = await getBedImageHistory(id);
    return res.json({
      success: true,
      message: "Cập nhật ảnh luống thành công",
      data: { bed_id: id, ...images, sync: syncResult },
    });
  } catch (error) {
    if (transaction && !transaction.finished) await transaction.rollback();
    console.error("Update bed images error:", error);
    return res.status(500).json({ success: false, message: "Lỗi server khi cập nhật ảnh luống" });
  }
};

export const getAllBedsByProvider = async (req, res) => {
  try {
    const { search, garden_id, status, is_visible } = req.query;
    const { page, limit, offset } = parsePagination(req.query);
    const gardenId = garden_id ? parsePositiveInt(garden_id) : null;

    if (garden_id && !gardenId) {
      return res.status(400).json({ success: false, message: "garden_id không hợp lệ" });
    }

    const whereClause = { user_id: req.user.id };

    if (search) {
      whereClause.name = { [Op.like]: `%${search}%` };
    }

    if (gardenId) {
      whereClause.garden_id = gardenId;
    }

    if (status && status !== 'all') {
      whereClause.status = status;
    }

    if (is_visible !== undefined && is_visible !== 'all') {
      whereClause.is_visible = parseBooleanInput(is_visible, true);
    }

    const { count, rows } = await Beds.findAndCountAll({
      where: whereClause,
      limit,
      offset,
      order: [["created_at", "DESC"]],
    });

    const cells = await Cell.findAll({
      where: { bed_id: rows.map((bed) => bed.id) },
    });

    const bedCells = rows.map(bed => {
      const bedCells = cells.filter(cell => cell.bed_id === bed.id);
      return {
        ...bed.toJSON(),
        cells: bedCells,
        total_cells: bedCells.length
      };
    });

    res.json({
      success: true,
      data: {
        beds: bedCells,
        pagination: {
          currentPage: page,
          totalPages: Math.ceil(count / limit),
          totalItems: count,
          itemsPerPage: limit,
        },
      },
    });
  } catch (error) {
    console.error("Get beds by provider error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi lấy danh sách luống của nhà cung cấp",
    });
  }
};

export const getOneBedByProvider = async (req, res) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: "id luống không hợp lệ" });
    }

    const bed = await Beds.findOne({
      where: { id, user_id: req.user.id },
    });

    if (!bed) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy luống",
      });
    }

    const cells = await Cell.findAll({
      where: { bed_id: bed.id },
    });

    const bedWithCells = {
      ...bed.toJSON(),
      cells: cells,
      total_cells: cells.length
    };

    res.json({
      success: true,
      data: bedWithCells,
    });
  } catch (error) {
    console.error("Get bed by ID error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi lấy thông tin luống",
    });
  }
};

export const createBed = async (req, res) => {
  let transaction = null;
  try {
    const { name, garden_id, number_cells, column, status, birth_date, is_visible, product_name, product_description, product_category_id, product_price, product_import_price, product_commission_percent, product_images, require_terms_consent, camera_url, camera_username, camera_password } = req.body;

    if (!name || !garden_id || !column || !status || !birth_date) {
      return res.status(400).json({
        success: false,
        message: "Tên, ID vườn, cột, trạng thái và ngày sinh là bắt buộc",
      });
    }

    if (!product_name) {
      return res.status(400).json({
        success: false,
        message: "product_name là bắt buộc khi tạo bed",
      });
    }

    let age = null;
    if (birth_date) {
      const birth = new Date(birth_date);
      const now = new Date();
      let totalMonths = (now.getFullYear() - birth.getFullYear()) * 12 + (now.getMonth() - birth.getMonth());
      if (now.getDate() < birth.getDate()) {
        totalMonths--;
      }
      age = Math.max(1, Math.floor(totalMonths / 12) + 1);
    }

    transaction = await sequelize.transaction();

    const bedData = {
      name,
      garden_id,
      user_id: req.user.id,
      column,
      age,
      status,
      birth_date,
      is_visible: parseBooleanInput(is_visible, true)
    };

    const bed = await Beds.create(bedData, { transaction });

    const existingCells = await Cell.findAll({
      where: { bed_id: bed.id },
      attributes: ['number'],
    });

    const existingNumbers = new Set(existingCells.map(cell => cell.number));

    const cellsToCreate = [];
    for (let i = 1; i <= number_cells; i++) {
      if (!existingNumbers.has(i)) {
        cellsToCreate.push({
          bed_id: bed.id,
          number: i,
        });
      }
    }

    const createdCells = await Cell.bulkCreate(cellsToCreate, { transaction });

    let createdProduct = null;
    let imageUrls = [];
    if (req.files && req.files.length > 0) {
      try {
        imageUrls = await Common.uploadMultipleImagesToCloudinary(req.files);
      } catch (uploadError) {
        console.error("Image upload error:", uploadError);
        await transaction.rollback();
        transaction = null;
        return res.status(500).json({
          success: false,
          message: "Lỗi khi upload ảnh sản phẩm",
        });
      }
    }

    const baseSlug = product_name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
    const slugs = await generateUniqueSlug(product_name, baseSlug, 1);
    const product_slug = slugs[0];
    const productData = {
      name: product_name,
      slug: product_slug,
      stock: 0,
      status: status,
      birth_date: birth_date,
      age: age,
      user_id: req.user.id,
      bed_id: bed.id,
      garden_id: garden_id,
      camera_url: camera_url || null,
      camera_username: camera_username || null,
      camera_password: camera_password || null,
      description: product_description || null,
      category_id: product_category_id || null,
      price: product_price || 0,
      import_price: product_import_price || 0,
      commission_percent: canManageProductCommission(req.user) ? (product_commission_percent || 0) : 0,
      images: imageUrls.length > 0 ? imageUrls : (product_images || []),
      require_terms_consent: require_terms_consent || false,
      ...getInitialApprovalFields(req.user),
    };
    createdProduct = await Product.create(productData, { transaction });
    await syncBedImages(bed.id, productData.images, { userId: req.user.id, transaction });
    const treeProducts = await createTreeProductsForBed({
      parentProduct: createdProduct,
      cells: createdCells,
      bed,
      gardenId: garden_id,
      userId: req.user.id,
      transaction,
    });

    await transaction.commit();
    transaction = null;

    res.status(201).json({
      success: true,
      message: "Tạo luống và các ô thành công" + (createdProduct ? " cùng với product" : ""),
      data: {
        bed,
        created_cells: createdCells,
        skipped_cells: number_cells - createdCells.length,
        product: createdProduct || null,
        tree_products_count: treeProducts.length,
      },
    });
  } catch (error) {
    if (transaction) await transaction.rollback();
    console.error("Create bed error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi tạo luống",
    });
  }
};

export const updateBed = async (req, res) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: "id luống không hợp lệ" });
    }

    const { name, column, status, birth_date, is_visible, number_cells, product_name, product_description, product_category_id, product_price, product_import_price, product_commission_percent, require_terms_consent, camera_url, camera_username, camera_password, existing_images } = req.body;

    let whereClause;
    if (req.user.role === 'provider') {
      whereClause = { id, user_id: req.user.id };
    } else {
      whereClause = { id };
    }
    const bed = await Beds.findOne({ where: whereClause });
    if (!bed) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy luống",
      });
    }

    const oldAge = bed.age;
    const oldStatus = bed.status;
    const oldBirthDate = bed.birth_date;

    let newAge = bed.age;
    if (birth_date !== undefined) {
      const birth = new Date(birth_date);
      const now = new Date();
      let totalMonths = (now.getFullYear() - birth.getFullYear()) * 12 + (now.getMonth() - birth.getMonth());
      if (now.getDate() < birth.getDate()) {
        totalMonths--;
      }
      newAge = Math.max(1, Math.floor(totalMonths / 12) + 1);
    }
    const updateData = {};
    if (name !== undefined) updateData.name = name;
    if (column !== undefined) updateData.column = column;
    updateData.age = newAge;
    if (status !== undefined) updateData.status = status;
    if (is_visible !== undefined) updateData.is_visible = parseBooleanInput(is_visible, bed.is_visible);
    if (birth_date !== undefined) updateData.birth_date = birth_date;
    updateData.updated_at = new Date();

    await bed.update(updateData);

    let canUpdateCells = true;
    if (number_cells !== undefined) {
      const productsInBed = await Product.findAll({
        where: { bed_id: bed.id, is_active: true },
        attributes: ['id']
      });

      if (productsInBed.length > 0) {
        const productIds = productsInBed.map(p => p.id);
        const hasOrderItems = await OrderItem.count({
          where: { product_id: { [Op.in]: productIds } }
        });

        if (hasOrderItems > 0) {
          canUpdateCells = false;
        }
      }

      if (canUpdateCells) {
        const currentCells = await Cell.count({ where: { bed_id: bed.id } });

        if (number_cells < currentCells) {
          const cellsToDelete = currentCells - number_cells;

          const cellsInBed = await Cell.findAll({
            where: { bed_id: bed.id },
            attributes: ['id'],
            order: [['number', 'DESC']],
            limit: cellsToDelete,
            raw: true
          });

          if (cellsInBed.length > 0) {
            const cellIds = cellsInBed.map(c => c.id);
            await Cell.destroy({
              where: { id: { [Op.in]: cellIds } }
            });
          }
        } else if (number_cells > currentCells) {
          const cellsToAdd = number_cells - currentCells;
          const existingNumbers = await Cell.findAll({
            where: { bed_id: bed.id },
            attributes: ['number']
          }).then(cells => cells.map(c => c.number));

          const newCells = [];
          let cellNumber = Math.max(...existingNumbers, 0) + 1;
          for (let i = 0; i < cellsToAdd; i++) {
            newCells.push({
              bed_id: bed.id,
              number: cellNumber + i
            });
          }

          if (newCells.length > 0) {
            await Cell.bulkCreate(newCells);
          }
        }
      }
    }

    const bedProductUpdateData = {};
    if (newAge !== oldAge) bedProductUpdateData.age = newAge;
    if (status !== undefined && status !== oldStatus) bedProductUpdateData.status = status;
    if (birth_date !== undefined && birth_date !== oldBirthDate) bedProductUpdateData.birth_date = birth_date;

    if (product_name !== undefined) bedProductUpdateData.name = product_name;
    if (product_description !== undefined) bedProductUpdateData.description = product_description;
    if (product_category_id !== undefined) bedProductUpdateData.category_id = product_category_id;
    if (product_price !== undefined) bedProductUpdateData.price = product_price;
    if (product_import_price !== undefined) bedProductUpdateData.import_price = product_import_price;
    if (product_commission_percent !== undefined) {
      if (!canManageProductCommission(req.user)) {
        return res.status(403).json({
          success: false,
          message: "Bạn không có quyền chỉnh hoa hồng sản phẩm",
        });
      }
      bedProductUpdateData.commission_percent = product_commission_percent;
    }
    if (require_terms_consent !== undefined) bedProductUpdateData.require_terms_consent = require_terms_consent;
    if (camera_url !== undefined) bedProductUpdateData.camera_url = camera_url;
    if (camera_username !== undefined) bedProductUpdateData.camera_username = camera_username;
    if (camera_password !== undefined) bedProductUpdateData.camera_password = camera_password;

    let finalImages = [];

    if (existing_images) {
      if (Array.isArray(existing_images)) {
        finalImages = existing_images;
      } else if (typeof existing_images === 'string') {
        try {
          const parsed = JSON.parse(existing_images);
          finalImages = Array.isArray(parsed) ? parsed : [parsed];
        } catch {
          finalImages = existing_images.includes(',')
            ? existing_images.split(',').map((s) => s.trim()).filter(Boolean)
            : [existing_images];
        }
      } else if (typeof existing_images === 'object') {
        finalImages = Object.values(existing_images);
      }
    }

    if (req.files && req.files.length > 0) {
      try {
        const newImageUrls = await Common.uploadMultipleImagesToCloudinary(req.files);
        finalImages = [...finalImages, ...newImageUrls];
      } catch (uploadError) {
        console.error("Image upload error:", uploadError);
        return res.status(500).json({
          success: false,
          message: "Lỗi khi upload ảnh sản phẩm",
        });
      }
    }

    if (existing_images !== undefined || (req.files && req.files.length > 0)) {
      bedProductUpdateData.images = finalImages;
      await syncBedImages(bed.id, finalImages, { userId: req.user.id });
    }

    const shouldResetApproval =
      !canApproveProducts(req.user) &&
      Object.keys(bedProductUpdateData).some((key) => key !== 'commission_percent');

    if (shouldResetApproval) {
      Object.assign(bedProductUpdateData, getUpdateApprovalFields(req.user));
    }

    if (Object.keys(bedProductUpdateData).length > 0) {
      if (product_name !== undefined) {
        const productsInBed = await Product.findAll({
          where: { bed_id: bed.id },
          attributes: ['id', 'slug', 'name']
        });

        for (const product of productsInBed) {
          if (product.name === product_name) continue;
          const baseSlug = product_name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
          const newSlugs = await generateUniqueSlug(product_name, baseSlug, 1);
          bedProductUpdateData.slug = newSlugs[0];
        }
      }

      await Product.update(bedProductUpdateData, {
        where: { bed_id: bed.id }
      });
    }
    const responseData = {
      bed
    };

    const message = !canUpdateCells ? "Cập nhật luống thành công" : "Cập nhật luống thành công";

    res.json({
      success: true,
      message: message,
      data: responseData,
    });
  } catch (error) {
    console.error("Update bed error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi cập nhật luống",
    });
  }
};

export const deleteBed = async (req, res) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: "id luống không hợp lệ" });
    }

    const whereClause = { id };
    if (req.user.role !== 'admin') {
      whereClause.user_id = req.user.id;
    }
    const bed = await Beds.findOne({ where: whereClause });
    if (!bed) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy luống",
      });
    }

    const productsInBed = await Product.findAll({
      where: { bed_id: bed.id },
      attributes: ['id']
    });

    if (productsInBed.length > 0) {
      const productIds = productsInBed.map(p => p.id);
      const hasOrderItems = await OrderItem.count({
        where: { product_id: { [Op.in]: productIds } }
      });
      if (hasOrderItems > 0) {
        return res.status(400).json({
          success: false,
          message: "Không thể xóa luống vì có sản phẩm đã phát sinh giao dịch",
        });
      }
      const hasTransfers = await ProductTransfer.count({
        where: { product_id: { [Op.in]: productIds } }
      });
      if (hasTransfers > 0) {
        return res.status(400).json({
          success: false,
          message: "Không thể xóa luống vì có sản phẩm đã chuyển nhượng",
        });
      }
      await Product.destroy({
        where: { bed_id: bed.id }
      });
    }

    await Cell.destroy({
      where: { bed_id: bed.id }
    });

    await bed.destroy();

    res.json({
      success: true,
      message: "Xóa luống thành công",
    });
  } catch (error) {
    console.error("Delete bed error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi xóa luống",
    });
  }
};
