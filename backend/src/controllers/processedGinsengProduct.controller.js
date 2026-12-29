import { ProcessedGinsengProduct,OrderItem,Order} from "../models/index.js";
import { Op } from "sequelize";
import Common from "../helpers/Common.js";

const parseImagesInput = (value) => {
  if (value === undefined || value === null || value === '') return [];
  if (Array.isArray(value)) return value;
  if (typeof value !== 'string') return [];
  const normalized = value.trim();
  if (!normalized) return [];
  if (!normalized.startsWith('[') && !normalized.startsWith('{')) return [normalized];

  try {
    const parsed = JSON.parse(normalized);
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
};

const parseOptionalNumber = (value, fieldName, options = {}) => {
  if (value === undefined || value === null || value === '') {
    return { valid: true, value: undefined };
  }

  const number = Number(value);
  const { integer = false, min = 0, max } = options;
  const invalidInteger = integer && !Number.isInteger(number);
  const belowMin = min !== undefined && number < min;
  const aboveMax = max !== undefined && number > max;

  if (!Number.isFinite(number) || invalidInteger || belowMin || aboveMax) {
    return { valid: false, message: `${fieldName} không hợp lệ` };
  }

  return { valid: true, value: number };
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

const invalidNumberResponse = (res, parsed) => {
  return res.status(400).json({ success: false, message: parsed.message });
};

const generateUniqueSlug = async (baseName, baseSlug, count) => {
  const existingProducts = await ProcessedGinsengProduct.findAll({
    where: {
      slug: { [Op.like]: `${baseSlug}-%` }
    },
    attributes: ['slug']
  });
  let maxIndex = 0;
  const regex = new RegExp(`^${baseSlug}-(\\d+)$`);
  existingProducts.forEach(p => {
    const match = p.slug.match(regex);
    if (match) {
      const num = parseInt(match[1]);
      if (num > maxIndex) maxIndex = num;
    }
  });
  const slugs = [];
  for (let i = 1; i <= count; i++) {
    slugs.push(`${baseSlug}-${maxIndex + i}`);
  }
  return slugs;
};

export const getProcessedGinsengProductBySlug = async (req, res) => {
  try {
    const { slug } = req.params;
    const product = await ProcessedGinsengProduct.findOne({ where: { slug } });
    if (!product) {
      return res.status(404).json({ success: false, message: "Không tìm thấy sản phẩm chế biến từ sâm" });
    }
  const { import_price, ...rest } = product.toJSON();
  res.json({ success: true, data: rest });
  } catch (error) {
    console.error("Get processed ginseng product by slug error:", error);
    res.status(500).json({ success: false, message: "Lỗi server khi lấy sản phẩm chế biến từ sâm theo slug" });
  }
};

export const getFeaturedProcessedGinsengProducts = async (req, res) => {
  try {
    const limit = Math.min(parsePositiveInt(req.query.limit, 10), 100);
    const products = await ProcessedGinsengProduct.findAll({
      where: { is_active: true, is_featured: true },
      order: [["featured_order", "ASC"], ["created_at", "DESC"]],
      limit,
    });
      const productsWithoutImportPrice = products.map(p => {
        const { import_price, ...rest } = p.toJSON();
        return rest;
      });
      res.json({ success: true, data: productsWithoutImportPrice });
  } catch (error) {
    console.error("Get featured processed ginseng products error:", error);
    res.status(500).json({ success: false, message: "Lỗi server khi lấy sản phẩm chế biến từ sâm nổi bật" });
  }
};
export const getProcessedGinsengProductsByAdmin = async (req, res) => {
  try {
  const { search, is_active, slug } = req.query;
    const { page, limit, offset } = parsePagination(req.query);

    const whereClause = {  };
    if (slug) {
      whereClause.slug = { [Op.like]: `%${slug}%` };
    }


    if (search) {
      whereClause[Op.or] = [
        { name: { [Op.like]: `%${search}%` } },
        { description: { [Op.like]: `%${search}%` } },
      ];
    }

    if (is_active !== undefined) {
      whereClause.is_active = is_active === 'true';
    }

    const { count, rows } = await ProcessedGinsengProduct.findAndCountAll({
      where: whereClause,
      limit,
      offset,
      order: [["created_at", "DESC"]],
    });

    res.json({
      success: true,
      data: {
        products: rows,
        pagination: {
          currentPage: page,
          totalPages: Math.ceil(count / limit),
          totalItems: count,
          itemsPerPage: limit,
        },
      },
    });
  } catch (error) {
    console.error("Get processed ginseng products error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi lấy danh sách sản phẩm chế biến từ sâm",
    });
  }
};
export const getProcessedGinsengProducts = async (req, res) => {
  try {
  const { search, is_active, slug } = req.query;
    const { page, limit, offset } = parsePagination(req.query);

    const whereClause = { is_active: true };
    if (slug) {
      whereClause.slug = { [Op.like]: `%${slug}%` };
    }


    if (search) {
      whereClause[Op.or] = [
        { name: { [Op.like]: `%${search}%` } },
        { description: { [Op.like]: `%${search}%` } },
      ];
    }

    if (is_active !== undefined) {
      whereClause.is_active = is_active === 'true';
    }

  
    const { count, rows } = await ProcessedGinsengProduct.findAndCountAll({
      where: whereClause,
      limit,
      offset,
      order: [["created_at", "DESC"]],
    });

    const productIds = rows.map(p => p.id);
    const validOrderStatuses = ['paid', 'completed', 'processing'];
    const soldItems = await OrderItem.findAll({
      attributes: ['processed_ginseng_product_id', [OrderItem.sequelize.fn('SUM', OrderItem.sequelize.col('quantity')), 'sold_quantity']],
      where: {
        processed_ginseng_product_id: { [Op.in]: productIds }
      },
      include: [{
        model: Order,
        attributes: [],
        where: { status: { [Op.in]: validOrderStatuses } }
      }],
      group: ['processed_ginseng_product_id']
    });
    const soldMap = {};
    soldItems.forEach(item => {
      soldMap[item.processed_ginseng_product_id] = parseInt(item.get('sold_quantity')) || 0;
    });
    const productsWithSold = rows.map(p => {
      const { import_price, ...rest } = p.toJSON();
      return {
        ...rest,
        sold_quantity: soldMap[p.id] || 0
      };
    });

    res.json({
      success: true,
      data: {
        products: productsWithSold,
        pagination: {
          currentPage: page,
          totalPages: Math.ceil(count / limit),
          totalItems: count,
          itemsPerPage: limit,
        },
      },
    });
  } catch (error) {
    console.error("Get processed ginseng products error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi lấy danh sách sản phẩm chế biến từ sâm",
    });
  }
};

export const getProcessedGinsengProductsByProvider = async (req, res) => {
  try {
    const { search, is_active } = req.query;
    const { page, limit, offset } = parsePagination(req.query);
    const whereClause = { user_id: req.user.id };

    if (search) {
      whereClause[Op.or] = [
        { name: { [Op.like]: `%${search}%` } },
        { description: { [Op.like]: `%${search}%` } },
      ];
    }

    if (is_active !== undefined) {
      whereClause.is_active = is_active === 'true';
    }

    const { count, rows } = await ProcessedGinsengProduct.findAndCountAll({
      where: whereClause,
      limit,
      offset,
      order: [["created_at", "DESC"]],
    });

    res.json({
      success: true,
      data: {
        products: rows,
        pagination: {
          currentPage: page,
          totalPages: Math.ceil(count / limit),
          totalItems: count,
          itemsPerPage: limit,
        },
      },
    });
  } catch (error) {
    console.error("Get processed ginseng products by provider error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi lấy danh sách sản phẩm chế biến từ sâm của nhà cung cấp",
    });
  }
};

export const getOneProcessedGinsengProductByProvider = async (req, res) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: "id sản phẩm không hợp lệ" });
    }

    const whereClause = { id, user_id: req.user.id };

    const product = await ProcessedGinsengProduct.findOne({ where: whereClause });

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy sản phẩm chế biến từ sâm",
      });
    }

    res.json({
      success: true,
      data: product,
    });
  } catch (error) {
    console.error("Get processed ginseng product by ID error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi lấy thông tin sản phẩm chế biến từ sâm",
    });
  }
};

export const getProcessedGinsengProductById = async (req, res) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: "id sản phẩm không hợp lệ" });
    }

    const whereClause = { id };

    const userRole = req.user?.role;
    if (userRole !== 'admin') {
      whereClause.is_active = true;
    }

    const product = await ProcessedGinsengProduct.findOne({ where: whereClause });

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy sản phẩm chế biến từ sâm",
      });
    }

    res.json({
      success: true,
      data: product,
    });
  } catch (error) {
    console.error("Get processed ginseng product by ID error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi lấy thông tin sản phẩm chế biến từ sâm",
    });
  }
};

export const createProcessedGinsengProduct = async (req, res) => {
  try {
    const {
      name,
      name_en,
      description,
      description_en,
      init_selling_price,
      percent_discount,
      tag,
      tag_en,
      color,
      import_price,
      stock,
      is_active = true
    } = req.body;

    if (!name) {
      return res.status(400).json({
        success: false,
        message: "Tên sản phẩm là bắt buộc",
      });
    }

    let imageUrls = [];
    if (req.files && req.files.length > 0) {
      try {
        imageUrls = await Common.uploadMultipleImagesToCloudinary(req.files);
      } catch (uploadError) {
        console.error("Image upload error:", uploadError);
        return res.status(500).json({
          success: false,
          message: "Lỗi khi upload ảnh sản phẩm",
        });
      }
    }

    if (req.body.images) {
      const imgs = parseImagesInput(req.body.images);
      if (!imgs) {
        return res.status(400).json({ success: false, message: "images không đúng định dạng JSON array" });
      }
      imageUrls = imageUrls.concat(imgs);
    }

    const baseSlug = name
      .toLowerCase()
      .normalize('NFD')
      .replace(/\p{Diacritic}/gu, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .replace(/-+/g, '-');
    const slugs = await generateUniqueSlug(name, baseSlug, 1);
    const slug = slugs[0];

    const parsedInitPrice = parseOptionalNumber(init_selling_price, "Giá bán ban đầu");
    if (!parsedInitPrice.valid) return invalidNumberResponse(res, parsedInitPrice);

    const parsedPercentDiscount = parseOptionalNumber(percent_discount, "Phần trăm giảm giá", { max: 100 });
    if (!parsedPercentDiscount.valid) return invalidNumberResponse(res, parsedPercentDiscount);

    const parsedImportPrice = parseOptionalNumber(import_price, "Giá nhập", { integer: true });
    if (!parsedImportPrice.valid) return invalidNumberResponse(res, parsedImportPrice);

    const parsedStock = parseOptionalNumber(stock, "Tồn kho", { integer: true });
    if (!parsedStock.valid) return invalidNumberResponse(res, parsedStock);

    const initPrice = parsedInitPrice.value ?? 0;
    const percentDiscount = parsedPercentDiscount.value ?? 0;
    const calculatedPrice = Math.round(initPrice - (initPrice * percentDiscount / 100));

    const productData = {
      name,
      name_en: name_en || null,
      slug,
      description,
      description_en: description_en || null,
      tag_en: tag_en || null,
      init_selling_price: initPrice,
      percent_discount: percentDiscount,
      tag,
      color,
      price: calculatedPrice,
      import_price: parsedImportPrice.value ?? 0,
      stock: parsedStock.value ?? 0,
      images: imageUrls.length ? imageUrls : null,
      is_active,
      user_id: req.user.id
    };

    const product = await ProcessedGinsengProduct.create(productData);

    res.status(201).json({
      success: true,
      message: "Tạo sản phẩm chế biến từ sâm thành công",
      data: product,
    });
  } catch (error) {
    console.error("Create processed ginseng product error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi tạo sản phẩm chế biến từ sâm",
    });
  }
};

export const updateProcessedGinsengProduct = async (req, res) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: "id sản phẩm không hợp lệ" });
    }

    const {
      name,
      name_en,
      slug,
      description,
      description_en,
      init_selling_price,
      percent_discount,
      import_price,
      stock,
      tag,
      tag_en,
      color,
      images,
      is_active,
      is_featured,
      commission_percent
      
    } = req.body;

    const whereClause = { id };
    if (req.user.role === 'provider') {
      whereClause.user_id = req.user.id;
    }

    const product = await ProcessedGinsengProduct.findOne({ where: whereClause });
    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy sản phẩm chế biến từ sâm",
      });
    }

    const parsedInitPrice = parseOptionalNumber(init_selling_price, "Giá bán ban đầu");
    if (!parsedInitPrice.valid) return invalidNumberResponse(res, parsedInitPrice);

    const parsedPercentDiscount = parseOptionalNumber(percent_discount, "Phần trăm giảm giá", { max: 100 });
    if (!parsedPercentDiscount.valid) return invalidNumberResponse(res, parsedPercentDiscount);

    const parsedImportPrice = parseOptionalNumber(import_price, "Giá nhập", { integer: true });
    if (!parsedImportPrice.valid) return invalidNumberResponse(res, parsedImportPrice);

    const parsedStock = parseOptionalNumber(stock, "Tồn kho", { integer: true });
    if (!parsedStock.valid) return invalidNumberResponse(res, parsedStock);

    const parsedCommissionPercent = parseOptionalNumber(commission_percent, "Phần trăm hoa hồng", { max: 100 });
    if (!parsedCommissionPercent.valid) return invalidNumberResponse(res, parsedCommissionPercent);

    const updateData = {};
    if (name !== undefined) updateData.name = name;
    if (name_en !== undefined) updateData.name_en = name_en || null;
    if (slug !== undefined) updateData.slug = slug;
    if (description !== undefined) updateData.description = description;
    if (description_en !== undefined) updateData.description_en = description_en || null;
    if (parsedInitPrice.value !== undefined) updateData.init_selling_price = parsedInitPrice.value;
    if (parsedPercentDiscount.value !== undefined) updateData.percent_discount = parsedPercentDiscount.value;
    if (parsedImportPrice.value !== undefined) updateData.import_price = parsedImportPrice.value;
    if (parsedStock.value !== undefined) updateData.stock = parsedStock.value;
    if (is_featured !== undefined) updateData.is_featured = is_featured;
    if (is_active !== undefined) updateData.is_active = is_active;
    if( tag !== undefined) updateData.tag = tag;
    if (tag_en !== undefined) updateData.tag_en = tag_en || null;
    if( color !== undefined) updateData.color = color;
    if( parsedCommissionPercent.value !== undefined) updateData.commission_percent = parsedCommissionPercent.value;
    const newInitPrice = parsedInitPrice.value !== undefined ? parsedInitPrice.value : Number(product.init_selling_price || 0);
    const newPercentDiscount = parsedPercentDiscount.value !== undefined ? parsedPercentDiscount.value : Number(product.percent_discount || 0);
    
    if (init_selling_price !== undefined || percent_discount !== undefined) {
      updateData.price = Math.round(newInitPrice - (newInitPrice * newPercentDiscount / 100));
    }

    let imageUrls = [];
    if (req.files && req.files.length > 0) {
      try {
        imageUrls = await Common.uploadMultipleImagesToCloudinary(req.files);
      } catch (uploadError) {
        console.error("Image upload error:", uploadError);
        return res.status(500).json({
          success: false,
          message: "Lỗi khi upload ảnh sản phẩm",
        });
      }
    }

    if (images !== undefined) {
      const imgs = parseImagesInput(images);
      if (!imgs) {
        return res.status(400).json({ success: false, message: "images không đúng định dạng JSON array" });
      }
      imageUrls = imageUrls.concat(imgs);
    }

    if (imageUrls.length) updateData.images = imageUrls;
    updateData.updated_at = new Date();

    await product.update(updateData);

    res.json({
      success: true,
      message: "Cập nhật sản phẩm chế biến từ sâm thành công",
      data: product,
    });
  } catch (error) {
    console.error("Update processed ginseng product error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi cập nhật sản phẩm chế biến từ sâm",
    });
  }
};

export const deleteProcessedGinsengProduct = async (req, res) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: "id sản phẩm không hợp lệ" });
    }

    const whereClause = { id };
    if (req.user.role === 'provider') {
      whereClause.user_id = req.user.id;
    }
    const product = await ProcessedGinsengProduct.findOne({ where: whereClause });
    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy sản phẩm chế biến từ sâm",
      });
    }

    await product.destroy();

    res.json({
      success: true,
      message: "Xóa sản phẩm chế biến từ sâm thành công",
    });
  } catch (error) {
    console.error("Delete processed ginseng product error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi xóa sản phẩm chế biến từ sâm",
    });
  }
};
