import {
  Branch,
  ProcessedGinsengProduct,
  BranchProcessedProduct,
  Order,
  OrderItem,
  PaymentMethod,
  ShippingFee,
  User,
  Wallet,
} from "../models/index.js";
import { sequelize } from "../config/database.js";
import { isPointPaymentCode } from "../helpers/paymentMethodCodes.js";
import BranchProductLogHelper from "../helpers/branchProductLogHelper.js";
import { Op } from "sequelize";

const parseOptionalNumber = (value, fieldName, options = {}) => {
  if (value === undefined || value === null || value === "") {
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

const invalidNumberResponse = (res, parsed) => {
  return res.status(400).json({ success: false, message: parsed.message });
};

const getSingleValue = (value) => Array.isArray(value) ? value[0] : value;

const parsePagination = (query, defaultLimit = 10) => {
  const parsedPage = parseOptionalNumber(getSingleValue(query.page), "Trang", { integer: true, min: 1 });
  const parsedLimit = parseOptionalNumber(getSingleValue(query.limit), "Số lượng", { integer: true, min: 1 });
  return {
    valid: parsedPage.valid && parsedLimit.valid,
    message: parsedPage.valid ? parsedLimit.message : parsedPage.message,
    page: parsedPage.value ?? 1,
    limit: Math.min(parsedLimit.value ?? defaultLimit, 100),
  };
};

const parseBooleanFilter = (value, fieldName) => {
  if (value === undefined || value === null || value === "") return { valid: true, value: undefined };
  const normalized = String(getSingleValue(value)).trim().toLowerCase();
  if (["true", "1", "yes", "on"].includes(normalized)) return { valid: true, value: true };
  if (["false", "0", "no", "off"].includes(normalized)) return { valid: true, value: false };
  return { valid: false, message: `${fieldName} không hợp lệ` };
};

export const getBranchProducts = async (req, res) => {
  try {
    const {
      search,
      is_available,
      is_active,
      branch_id: queryBranchId,
    } = req.query;
    const branch_id = req.params.branch_id || queryBranchId;
    const pagination = parsePagination(req.query, 10);
    if (!pagination.valid) return res.status(400).json({ success: false, message: pagination.message });
    const { page: parsedPage, limit: parsedLimit } = pagination;
    const offset = (parsedPage - 1) * parsedLimit;
    const parsedBranchId = parseOptionalNumber(branch_id, "ID chi nhánh", { integer: true, min: 1 });
    if (!parsedBranchId.valid) return invalidNumberResponse(res, parsedBranchId);
    const parsedIsAvailable = parseBooleanFilter(is_available, "Trạng thái còn hàng");
    if (!parsedIsAvailable.valid) return res.status(400).json({ success: false, message: parsedIsAvailable.message });
    const parsedIsActive = parseBooleanFilter(is_active, "Trạng thái hoạt động");
    if (!parsedIsActive.valid) return res.status(400).json({ success: false, message: parsedIsActive.message });

    const whereClause = {};

    if (parsedBranchId.value !== undefined) {
      whereClause.branch_id = parsedBranchId.value;
    }

    if (parsedIsAvailable.value !== undefined) {
      whereClause.is_available = parsedIsAvailable.value;
    }

    if (parsedIsActive.value !== undefined) {
      whereClause.is_active = parsedIsActive.value;
    }
   

    let includeOptions = [
      {
        model: ProcessedGinsengProduct,
        as: "product",
        where: search ? { name: { [Op.like]: `%${search}%` } } : undefined,
        required: search ? true : false,
      },
      {
        model: Branch,
        required: false,
      },
    ];



    const { count, rows } = await BranchProcessedProduct.findAndCountAll({
      where: whereClause,
      attributes: {  exclude: ['import_price'] },
      include: includeOptions,
      limit: parsedLimit,
      offset: offset,
      order: [["created_at", "DESC"]],
    });

    res.json({
      success: true,
      data: {
        products: rows,
        pagination: {
          currentPage: parsedPage,
          totalPages: Math.ceil(count / parsedLimit),
          totalItems: count,
          itemsPerPage: parsedLimit,
        },
      },
    });
  } catch (error) {
    console.error("Get branch products error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi lấy danh sách sản phẩm chi nhánh",
      error: 'Internal server error',
    });
  }
};

export const getBranchProductsByManager = async (req, res) => {
  try {
    const {
      search,
      is_available,
      is_active,
      branch_id,
    } = req.query;
    const pagination = parsePagination(req.query, 10);
    if (!pagination.valid) return res.status(400).json({ success: false, message: pagination.message });
    const { page: parsedPage, limit: parsedLimit } = pagination;
    const offset = (parsedPage - 1) * parsedLimit;
    const parsedBranchId = parseOptionalNumber(branch_id, "ID chi nhánh", { integer: true, min: 1 });
    if (!parsedBranchId.valid) return invalidNumberResponse(res, parsedBranchId);
    const parsedIsAvailable = parseBooleanFilter(is_available, "Trạng thái còn hàng");
    if (!parsedIsAvailable.valid) return res.status(400).json({ success: false, message: parsedIsAvailable.message });
    const parsedIsActive = parseBooleanFilter(is_active, "Trạng thái hoạt động");
    if (!parsedIsActive.valid) return res.status(400).json({ success: false, message: parsedIsActive.message });

    const whereClause = {};

    if (parsedBranchId.value !== undefined) {
      whereClause.branch_id = parsedBranchId.value;
    }

    if (parsedIsAvailable.value !== undefined) {
      whereClause.is_available = parsedIsAvailable.value;
    }

    if (parsedIsActive.value !== undefined) {
      whereClause.is_active = parsedIsActive.value;
    }
   

    let includeOptions = [
      {
        model: ProcessedGinsengProduct,
        as: "product",
        where: search ? { name: { [Op.like]: `%${search}%` } } : undefined,
        required: search ? true : false,
      },
      {
        model: Branch,
        required: false,
      },
    ];



    const { count, rows } = await BranchProcessedProduct.findAndCountAll({
      where: whereClause,
      include: includeOptions,
      limit: parsedLimit,
      offset: offset,
      order: [["created_at", "DESC"]],
    });

    res.json({
      success: true,
      data: {
        products: rows,
        pagination: {
          currentPage: parsedPage,
          totalPages: Math.ceil(count / parsedLimit),
          totalItems: count,
          itemsPerPage: parsedLimit,
        },
      },
    });
  } catch (error) {
    console.error("Get branch products error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi lấy danh sách sản phẩm chi nhánh",
      error: 'Internal server error',
    });
  }
};


export const getBranchProductById = async (req, res) => {
  try {
    const { branch_id, product_id } = req.params;
    const parsedBranchId = parseOptionalNumber(branch_id, "ID chi nhánh", { integer: true, min: 1 });
    const parsedProductId = parseOptionalNumber(product_id, "ID sản phẩm chi nhánh", { integer: true, min: 1 });
    if (!parsedBranchId.valid) return invalidNumberResponse(res, parsedBranchId);
    if (!parsedProductId.valid) return invalidNumberResponse(res, parsedProductId);

    const branchProduct = await BranchProcessedProduct.findOne({
      where: { id: parsedProductId.value, branch_id: parsedBranchId.value },
      attributes: { exclude: ['import_price'] },
      include: [
        {
          model: ProcessedGinsengProduct,
          as: "product",
        },
        {
          model: Branch,
        },
      ],
    });

    if (!branchProduct) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy sản phẩm tại chi nhánh này",
      });
    }

    res.json({
      success: true,
      data: branchProduct,
    });
  } catch (error) {
    console.error("Get branch product by ID error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi lấy thông tin sản phẩm chi nhánh",
      error: 'Internal server error',
    });
  }
};

export const addProductToBranch = async (req, res) => {
  try {
    const { branch_id } = req.params;
    const parsedBranchId = parseOptionalNumber(branch_id, "ID chi nhánh", { integer: true, min: 1 });
    if (!parsedBranchId.valid) return invalidNumberResponse(res, parsedBranchId);

    const {
      processed_ginseng_product_id,
      init_selling_price,
      percent_discount = 0,
      import_price,
      stock,
      initial_stock,
      commission_percent,
      is_available = true,
      is_active = true,
    } = req.body;

    if (
      !processed_ginseng_product_id ||
      init_selling_price === undefined ||
      import_price === undefined ||
      stock === undefined
    ) {
      return res.status(400).json({
        success: false,
        message: "Sản phẩm, giá bán khởi điểm, giá nhập và stock là bắt buộc",
      });
    }

    const parsedProductId = parseOptionalNumber(
      processed_ginseng_product_id,
      "Sản phẩm",
      { integer: true, min: 1 }
    );
    if (!parsedProductId.valid) return invalidNumberResponse(res, parsedProductId);

    const parsedInitSellingPrice = parseOptionalNumber(
      init_selling_price,
      "Giá bán khởi điểm",
      { integer: true }
    );
    if (!parsedInitSellingPrice.valid) return invalidNumberResponse(res, parsedInitSellingPrice);

    const parsedPercentDiscount = parseOptionalNumber(
      percent_discount,
      "Phần trăm giảm giá",
      { max: 100 }
    );
    if (!parsedPercentDiscount.valid) return invalidNumberResponse(res, parsedPercentDiscount);

    const parsedImportPrice = parseOptionalNumber(import_price, "Giá nhập", {
      integer: true,
    });
    if (!parsedImportPrice.valid) return invalidNumberResponse(res, parsedImportPrice);

    const parsedStock = parseOptionalNumber(stock, "Tồn kho", {
      integer: true,
    });
    if (!parsedStock.valid) return invalidNumberResponse(res, parsedStock);

    const parsedInitialStock = parseOptionalNumber(initial_stock, "Tồn kho ban đầu", {
      integer: true,
    });
    if (!parsedInitialStock.valid) return invalidNumberResponse(res, parsedInitialStock);

    const parsedCommissionPercent = parseOptionalNumber(
      commission_percent,
      "Phần trăm hoa hồng",
      { max: 100 }
    );
    if (!parsedCommissionPercent.valid) return invalidNumberResponse(res, parsedCommissionPercent);

    const branch = await Branch.findByPk(parsedBranchId.value);
    if (!branch) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy chi nhánh",
      });
    }

    const product = await ProcessedGinsengProduct.findByPk(
      parsedProductId.value
    );
    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy sản phẩm",
      });
    }

    const existing = await BranchProcessedProduct.findOne({
      where: { branch_id: parsedBranchId.value, processed_ginseng_product_id: parsedProductId.value },
    });
    if (existing) {
      return res.status(400).json({
        success: false,
        message: "Sản phẩm này đã tồn tại trong chi nhánh",
      });
    }

    const calculatedPrice = Math.round(
      parsedInitSellingPrice.value * (1 - (parsedPercentDiscount.value ?? 0) / 100)
    );

    const branchProduct = await BranchProcessedProduct.create({
      branch_id: parsedBranchId.value,
      processed_ginseng_product_id: parsedProductId.value,
      price: calculatedPrice,
      init_selling_price: parsedInitSellingPrice.value,
      percent_discount: parsedPercentDiscount.value ?? 0,
      import_price: parsedImportPrice.value,
      stock: parsedStock.value,
      initial_stock: parsedInitialStock.value ?? parsedStock.value,
      commission_percent: parsedCommissionPercent.value ?? 0,
      is_available,
      is_active,
    });

    const createdBranchProduct = await BranchProcessedProduct.findByPk(
      branchProduct.id,
      {
        include: [
          {
            model: ProcessedGinsengProduct,
            as: "product",
          },
        ],
      }
    );

    await BranchProductLogHelper.logCreate(branchProduct, req.user?.id, {
      ipAddress: req.ip,
      userAgent: req.get("user-agent"),
    });

    res.status(201).json({
      success: true,
      message: "Thêm sản phẩm vào chi nhánh thành công",
      data: createdBranchProduct,
    });
  } catch (error) {
    console.error("Add product to branch error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi thêm sản phẩm vào chi nhánh",
      error: 'Internal server error',
    });
  }
};

export const updateBranchProduct = async (req, res) => {
  try {
    const { branch_id, product_id } = req.params;
    const parsedBranchId = parseOptionalNumber(branch_id, "ID chi nhánh", { integer: true, min: 1 });
    const parsedProductId = parseOptionalNumber(product_id, "ID sản phẩm chi nhánh", { integer: true, min: 1 });
    if (!parsedBranchId.valid) return invalidNumberResponse(res, parsedBranchId);
    if (!parsedProductId.valid) return invalidNumberResponse(res, parsedProductId);
    const {
      init_selling_price,
      percent_discount,
      import_price,
      stock,
      initial_stock,
      commission_percent,
      is_available,
      is_active,
      reason,
    } = req.body;

    const branchProduct = await BranchProcessedProduct.findOne({
      where: { id: parsedProductId.value, branch_id: parsedBranchId.value },
    });

    if (!branchProduct) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy sản phẩm tại chi nhánh này",
      });
    }

    const parsedInitSellingPrice = parseOptionalNumber(
      init_selling_price,
      "Giá bán khởi điểm",
      { integer: true }
    );
    if (!parsedInitSellingPrice.valid) return invalidNumberResponse(res, parsedInitSellingPrice);

    const parsedPercentDiscount = parseOptionalNumber(
      percent_discount,
      "Phần trăm giảm giá",
      { max: 100 }
    );
    if (!parsedPercentDiscount.valid) return invalidNumberResponse(res, parsedPercentDiscount);

    const parsedImportPrice = parseOptionalNumber(import_price, "Giá nhập", {
      integer: true,
    });
    if (!parsedImportPrice.valid) return invalidNumberResponse(res, parsedImportPrice);

    const parsedStock = parseOptionalNumber(stock, "Tồn kho", {
      integer: true,
    });
    if (!parsedStock.valid) return invalidNumberResponse(res, parsedStock);

    const parsedInitialStock = parseOptionalNumber(initial_stock, "Tồn kho ban đầu", {
      integer: true,
    });
    if (!parsedInitialStock.valid) return invalidNumberResponse(res, parsedInitialStock);

    const parsedCommissionPercent = parseOptionalNumber(
      commission_percent,
      "Phần trăm hoa hồng",
      { max: 100 }
    );
    if (!parsedCommissionPercent.valid) return invalidNumberResponse(res, parsedCommissionPercent);

    const updateData = {};
    
    if (init_selling_price !== undefined || percent_discount !== undefined) {
      const newInitSellingPrice = parsedInitSellingPrice.value !== undefined
        ? parsedInitSellingPrice.value
        : Number(branchProduct.init_selling_price || 0);
      const newPercentDiscount = parsedPercentDiscount.value !== undefined
        ? parsedPercentDiscount.value
        : Number(branchProduct.percent_discount || 0);
      
      const calculatedPrice = Math.round(
        newInitSellingPrice * (1 - newPercentDiscount / 100)
      );
      
      updateData.price = calculatedPrice;
      updateData.init_selling_price = newInitSellingPrice;
      updateData.percent_discount = newPercentDiscount;
    }
    
    if (parsedImportPrice.value !== undefined)
      updateData.import_price = parsedImportPrice.value;
    if (parsedStock.value !== undefined) updateData.stock = parsedStock.value;
    if (parsedInitialStock.value !== undefined)
      updateData.initial_stock = parsedInitialStock.value;
    if (parsedCommissionPercent.value !== undefined)
      updateData.commission_percent = parsedCommissionPercent.value;
    if (is_available !== undefined) updateData.is_available = is_available;
    if (is_active !== undefined) updateData.is_active = is_active;

    if (Object.keys(updateData).length === 0) {
      return res.status(400).json({
        success: false,
        message: "Không có dữ liệu để cập nhật",
      });
    }

    await branchProduct.update(updateData);

    await BranchProductLogHelper.logUpdate(
      branchProduct,
      updateData,
      req.user?.id,
      {
        ipAddress: req.ip,
        userAgent: req.get("user-agent"),
        reason: reason || null,
      }
    );

    const updatedBranchProduct = await BranchProcessedProduct.findByPk(
      product_id,
      {
        include: [
          {
            model: ProcessedGinsengProduct,
            as: "product",
            attributes: ["id", "name", "slug", "description"],
          },
        ],
      }
    );

    res.json({
      success: true,
      message: "Cập nhật sản phẩm chi nhánh thành công",
      data: updatedBranchProduct,
    });
  } catch (error) {
    console.error("Update branch product error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi cập nhật sản phẩm chi nhánh",
      error: 'Internal server error',
    });
  }
};

export const removeProductFromBranch = async (req, res) => {
  try {
    const { branch_id, product_id } = req.params;
    const parsedBranchId = parseOptionalNumber(branch_id, "ID chi nhánh", { integer: true, min: 1 });
    const parsedProductId = parseOptionalNumber(product_id, "ID sản phẩm chi nhánh", { integer: true, min: 1 });
    if (!parsedBranchId.valid) return invalidNumberResponse(res, parsedBranchId);
    if (!parsedProductId.valid) return invalidNumberResponse(res, parsedProductId);

    const branchProduct = await BranchProcessedProduct.findOne({
      where: { id: parsedProductId.value, branch_id: parsedBranchId.value },
    });

    if (!branchProduct) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy sản phẩm tại chi nhánh này",
      });
    }

    await BranchProductLogHelper.logDelete(branchProduct, req.user?.id, {
      ipAddress: req.ip,
      userAgent: req.get("user-agent"),
    });

    await branchProduct.destroy();

    res.json({
      success: true,
      message: "Xóa sản phẩm khỏi chi nhánh thành công",
    });
  } catch (error) {
    console.error("Remove product from branch error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi xóa sản phẩm khỏi chi nhánh",
      error: 'Internal server error',
    });
  }
};

export const getProductBranches = async (req, res) => {
  try {
    const { product_id } = req.params;
    const parsedProductId = parseOptionalNumber(product_id, "ID sản phẩm", { integer: true, min: 1 });
    if (!parsedProductId.valid) return invalidNumberResponse(res, parsedProductId);
    const pagination = parsePagination(req.query, 10);
    if (!pagination.valid) return res.status(400).json({ success: false, message: pagination.message });
    const { page: parsedPage, limit: parsedLimit } = pagination;
    const offset = (parsedPage - 1) * parsedLimit;

    const product = await ProcessedGinsengProduct.findByPk(parsedProductId.value);
    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy sản phẩm",
      });
    }

    const { count, rows } = await BranchProcessedProduct.findAndCountAll({
      where: { processed_ginseng_product_id: parsedProductId.value },
      attributes: { exclude: ['import_price'] },
      include: [
        {
          model: Branch,
        },
      ],
      limit: parsedLimit,
      offset: offset,
      order: [["created_at", "DESC"]],
    });

    res.json({
      success: true,
      data: {
        product: { id: product.id, name: product.name, slug: product.slug },
        branches: rows,
        pagination: {
          currentPage: parsedPage,
          totalPages: Math.ceil(count / parsedLimit),
          totalItems: count,
          itemsPerPage: parsedLimit,
        },
      },
    });
  } catch (error) {
    console.error("Get product branches error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi lấy danh sách chi nhánh có sản phẩm",
      error: 'Internal server error',
    });
  }
};

export const getProductsNotInBranch = async (req, res) => {
  try {
    const { branch_id } = req.params;
    const parsedBranchId = parseOptionalNumber(branch_id, "ID chi nhánh", { integer: true, min: 1 });
    if (!parsedBranchId.valid) return invalidNumberResponse(res, parsedBranchId);

    const { search } = req.query;
    const pagination = parsePagination(req.query, 10);
    if (!pagination.valid) return res.status(400).json({ success: false, message: pagination.message });
    const { page: parsedPage, limit: parsedLimit } = pagination;
    const offset = (parsedPage - 1) * parsedLimit;

    
    const branch = await Branch.findByPk(parsedBranchId.value);
    if (!branch) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy chi nhánh",
      });
    }

    const productsInBranch = await BranchProcessedProduct.findAll({
      where: { branch_id: parsedBranchId.value },
      attributes: ["processed_ginseng_product_id"],
      raw: true,
    });

    const productIdsInBranch = productsInBranch.map(
      (p) => p.processed_ginseng_product_id
    );

    const whereClause =
      productIdsInBranch.length > 0
        ? { id: { [Op.notIn]: productIdsInBranch } }
        : {};

    if (search) {
      whereClause.name = { [Op.like]: `%${search}%` };
    }

    const { count, rows } = await ProcessedGinsengProduct.findAndCountAll({
      where: whereClause,
      limit: parsedLimit,
      offset: offset,
      order: [["created_at", "DESC"]],
    });

    res.json({
      success: true,
      data: {
        branch: { id: branch.id, name: branch.name, code: branch.code },
        products: rows,
        pagination: {
          currentPage: parsedPage,
          totalPages: Math.ceil(count / parsedLimit),
          totalItems: count,
          itemsPerPage: parsedLimit,
        },
      },
    });
  } catch (error) {
    console.error("Get products not in branch error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi lấy danh sách sản phẩm chưa có trong chi nhánh",
      error: 'Internal server error',
    });
  }
};

export const bulkAddProductsToBranch = async (req, res) => {
  try {
    const { branch_id } = req.params;
    const parsedBranchId = parseOptionalNumber(branch_id, "ID chi nhánh", { integer: true, min: 1 });
    if (!parsedBranchId.valid) return invalidNumberResponse(res, parsedBranchId);

    const { products } = req.body;

    if (!Array.isArray(products) || products.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Danh sách sản phẩm không hợp lệ",
      });
    }

    const branch = await Branch.findByPk(parsedBranchId.value);
    if (!branch) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy chi nhánh",
      });
    }

    const created = [];
    const errors = [];

    for (let i = 0; i < products.length; i++) {
      try {
        const {
          processed_ginseng_product_id,
          init_selling_price,
          percent_discount = 0,
          import_price,
          stock,
          initial_stock,
          commission_percent = 0,
          is_available = true,
          is_active = true,
        } = products[i];

        if (
          !processed_ginseng_product_id ||
          init_selling_price === undefined ||
          import_price === undefined ||
          stock === undefined
        ) {
          errors.push({ index: i, message: "Thiếu thông tin bắt buộc" });
          continue;
        }

        const parsedProductId = parseOptionalNumber(
          processed_ginseng_product_id,
          "Sản phẩm",
          { integer: true, min: 1 }
        );
        const parsedInitSellingPrice = parseOptionalNumber(
          init_selling_price,
          "Giá bán khởi điểm",
          { integer: true }
        );
        const parsedPercentDiscount = parseOptionalNumber(
          percent_discount,
          "Phần trăm giảm giá",
          { max: 100 }
        );
        const parsedImportPrice = parseOptionalNumber(import_price, "Giá nhập", {
          integer: true,
        });
        const parsedStock = parseOptionalNumber(stock, "Tồn kho", {
          integer: true,
        });
        const parsedInitialStock = parseOptionalNumber(
          initial_stock,
          "Tồn kho ban đầu",
          { integer: true }
        );
        const parsedCommissionPercent = parseOptionalNumber(
          commission_percent,
          "Phần trăm hoa hồng",
          { max: 100 }
        );

        const invalidNumber = [
          parsedProductId,
          parsedInitSellingPrice,
          parsedPercentDiscount,
          parsedImportPrice,
          parsedStock,
          parsedInitialStock,
          parsedCommissionPercent,
        ].find((parsed) => !parsed.valid);
        if (invalidNumber) {
          errors.push({ index: i, message: invalidNumber.message });
          continue;
        }

        const product = await ProcessedGinsengProduct.findByPk(
          parsedProductId.value
        );
        if (!product) {
          errors.push({ index: i, message: "Sản phẩm không tồn tại" });
          continue;
        }

        const existing = await BranchProcessedProduct.findOne({
          where: { branch_id: parsedBranchId.value, processed_ginseng_product_id: parsedProductId.value },
        });
        if (existing) {
          errors.push({
            index: i,
            message: "Sản phẩm đã tồn tại trong chi nhánh",
          });
          continue;
        }

        const calculatedPrice = Math.round(
          parsedInitSellingPrice.value * (1 - (parsedPercentDiscount.value ?? 0) / 100)
        );

        const branchProduct = await BranchProcessedProduct.create({
          branch_id: parsedBranchId.value,
          processed_ginseng_product_id: parsedProductId.value,
          price: calculatedPrice,
          init_selling_price: parsedInitSellingPrice.value,
          percent_discount: parsedPercentDiscount.value ?? 0,
          import_price: parsedImportPrice.value,
          stock: parsedStock.value,
          initial_stock: parsedInitialStock.value ?? parsedStock.value,
          commission_percent: parsedCommissionPercent.value ?? 0,
          is_available,
          is_active,
        });

        created.push(branchProduct);
      } catch (err) {
        errors.push({ index: i, message: 'Internal server error' });
      }
    }

    res.json({
      success: errors.length === 0,
      message: `Đã thêm ${created.length}/${products.length} sản phẩm`,
      data: {
        created: created.length,
        failed: errors.length,
        errors: errors.length > 0 ? errors : undefined,
      },
    });
  } catch (error) {
    console.error("Bulk add products error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi thêm hàng loạt sản phẩm",
      error: 'Internal server error',
    });
  }
};

export const createOrderFromProcessedGinseng = async (req, res) => {
  const transaction = await sequelize.transaction();

  try {
    const {
      branch_id,
      branch_product_id,
      quantity = 1,
      payment_method_id,
    } = req.body;

    if (!branch_id || !branch_product_id || !payment_method_id) {
      await transaction.rollback();
      return res.status(400).json({
        success: false,
        message:
          "branch_id, branch_product_id và payment_method_id là bắt buộc",
      });
    }

    const parsedBranchId = parseOptionalNumber(branch_id, "ID chi nhánh", {
      integer: true,
      min: 1,
    });
    if (!parsedBranchId.valid) {
      await transaction.rollback();
      return res.status(400).json({ success: false, message: parsedBranchId.message });
    }

    const parsedBranchProductId = parseOptionalNumber(
      branch_product_id,
      "ID sản phẩm chi nhánh",
      { integer: true, min: 1 }
    );
    if (!parsedBranchProductId.valid) {
      await transaction.rollback();
      return res.status(400).json({ success: false, message: parsedBranchProductId.message });
    }

    const parsedPaymentMethodId = parseOptionalNumber(
      payment_method_id,
      "Phương thức thanh toán",
      { integer: true, min: 1 }
    );
    if (!parsedPaymentMethodId.valid) {
      await transaction.rollback();
      return res.status(400).json({ success: false, message: parsedPaymentMethodId.message });
    }

    const parsedQuantity = parseOptionalNumber(quantity, "Số lượng", {
      integer: true,
      min: 1,
    });
    if (!parsedQuantity.valid) {
      await transaction.rollback();
      return res.status(400).json({
        success: false,
        message: parsedQuantity.message,
      });
    }

    const branch = await Branch.findByPk(parsedBranchId.value);
    if (!branch) {
      await transaction.rollback();
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy chi nhánh",
      });
    }

    const branchProduct = await BranchProcessedProduct.findOne({
      where: {
        id: parsedBranchProductId.value,
        branch_id: parsedBranchId.value,
      },
      include: [
        {
          model: ProcessedGinsengProduct,
          as: "product",
        },
      ],
    });

    if (!branchProduct) {
      await transaction.rollback();
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy sản phẩm tại chi nhánh này",
      });
    }

    if (!branchProduct.is_active) {
      await transaction.rollback();
      return res.status(400).json({
        success: false,
        message: "Sản phẩm không hoạt động tại chi nhánh này",
      });
    }

    if (!branchProduct.is_available) {
      await transaction.rollback();
      return res.status(400).json({
        success: false,
        message: "Sản phẩm không có sẵn tại chi nhánh này",
      });
    }

    if (branchProduct.stock < parsedQuantity.value) {
      await transaction.rollback();
      return res.status(400).json({
        success: false,
        message: `Không đủ số lượng sản phẩm. Còn lại: ${branchProduct.stock}`,
      });
    }

    const paymentMethod = await PaymentMethod.findByPk(parsedPaymentMethodId.value, {
      transaction,
    });
    if (!paymentMethod || paymentMethod.active === false) {
      await transaction.rollback();
      return res.status(400).json({
        success: false,
        message: "Phương thức thanh toán không hợp lệ",
      });
    }

    const subtotal = branchProduct.price * parsedQuantity.value;

    let shippingFeeValue = 0;
    let shippingFeeId = req.body.shipping_fee_id;
    if (shippingFeeId) {
      const parsedShippingFeeId = parseOptionalNumber(shippingFeeId, "Phí vận chuyển", {
        integer: true,
        min: 1,
      });
      if (!parsedShippingFeeId.valid) {
        await transaction.rollback();
        return res.status(400).json({ success: false, message: parsedShippingFeeId.message });
      }
      shippingFeeId = parsedShippingFeeId.value;
      const feeObj = await ShippingFee.findByPk(shippingFeeId, { transaction });
      if (feeObj) {
        shippingFeeValue = Number(feeObj.price) || 0;
      }
    }

    const totalAmount = subtotal + shippingFeeValue;

    if (isPointPaymentCode(paymentMethod.code)) {
      const userWallet = await Wallet.findOne({ where: { user_id: req.user.id }, transaction });
      if (!userWallet || Number(userWallet.balance) < Number(totalAmount)) {
        await transaction.rollback();
        return res.status(400).json({
          success: false,
          message: "Số dư điểm không đủ để thanh toán đơn hàng này",
        });
      }
    }

    const orderNo = `ORD${Date.now()}${Math.floor(Math.random() * 1000)}`;
    const orderData = {
      user_id: req.user.id,
      type: "processed_ginseng",
      order_no: orderNo,
      total_amount: totalAmount,
      subtotal: subtotal,
      shipping_fee: shippingFeeValue,
      shipping_fee_id: shippingFeeId || null,
      delivery_status: "preparing",
      payment_method_id: parsedPaymentMethodId.value,
      status: "pending",
      customer_name: req.body.customer_name || "",
      customer_phone: req.body.customer_phone || "",
      customer_email: req.body.customer_email || "",
      shipping_address: req.body.shipping_address || "",
      created_at: new Date(),
      updated_at: new Date(),
    };

    const order = await Order.create(orderData, { transaction });

    const orderItemData = {
      order_id: order.id,
      branch_processed_product_id: branchProduct.id,
      quantity: parsedQuantity.value,
      unit_price: branchProduct.price,
      total_price: subtotal,
      created_at: new Date(),
      updated_at: new Date(),
    };

    await OrderItem.create(orderItemData, { transaction });

    await branchProduct.update(
      {
        stock: branchProduct.stock - parsedQuantity.value,
      },
      { transaction }
    );

    await transaction.commit();

    try {
      const newOrder = await Order.findByPk(order.id, {
        include: [
          {
            model: OrderItem,
            include: [
              {
                model: BranchProcessedProduct,
                include: [
                  {
                    model: ProcessedGinsengProduct,
                    as: "product",
                  },
                ],
              },
            ],
          },
          {
            model: PaymentMethod,
          },
        ],
      });

      res.status(201).json({
        success: true,
        message: "Tạo đơn hàng từ sản phẩm sâm chế biến thành công",
        data: newOrder,
      });
    } catch (fetchError) {
      console.error("Fetch order error:", fetchError);
      res.status(201).json({
        success: true,
        message: "Tạo đơn hàng thành công",
        data: {
          order_id: order.id,
          order_no: orderNo,
          total_amount: totalAmount,
        },
      });
    }
  } catch (error) {
    if (!transaction.finished) {
      await transaction.rollback();
    }
    console.error("Create order from processed ginseng error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi tạo đơn hàng từ sản phẩm sâm chế biến",
      error: 'Internal server error',
    });
  }
};
