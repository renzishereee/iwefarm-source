import { Product, Garden, Beds, Cell, ProductTransfer, User, ProductFeeOptions, ProductService, Order, OrderItem } from "../models/index.js";
import QRCode from "qrcode";
import { Op } from "sequelize";
import { sequelize } from "../config/database.js";
import Common from "../helpers/Common.js";
import {checkValidateUser} from "../helpers/checkValidateUser.js";
import { NotificationService } from "../services/NotificationService.js";
import { sendAndPersistToUser } from "../helpers/notificationHelper.js";
import { hasPermission } from "../config/permissions.js";
import { syncParentStock } from "../services/ProductInventoryService.js";
import {
  getGroupedFeeOptionsForProduct,
  getDynamicPrice,
  getDynamicPriceByMonthAge,
  getPlantMonthAge,
  getVatPlantPercent,
  getVatCareProtectionPercent,
} from "../services/ProductFeeCalculator.js";
import { getCareHistoriesForProduct } from "../services/PlantCareHistoryService.js";
import {
  transferProductServices,
  transferProductsServices,
} from "../services/ProductOwnershipService.js";

const PRODUCT_APPROVAL_STATUSES = ['pending', 'approved', 'rejected'];

const isValidApprovalStatus = (status) => PRODUCT_APPROVAL_STATUSES.includes(status);

const applyApprovalFilter = (whereClause, approvalStatus) => {
  if (approvalStatus && approvalStatus !== 'all' && isValidApprovalStatus(approvalStatus)) {
    whereClause.approval_status = approvalStatus;
  }
};

const applyTemplateProductFilter = (whereClause, includeChildren = false) => {
  if (!includeChildren) {
    whereClause.parent_product_id = null;
  }
};

const canApproveProducts = (user) => user?.role === 'admin' || hasPermission(user, 'products.approve');

const canManageProductVisibility = (user) =>
  user?.role === 'admin' || hasPermission(user, 'products.manage_visibility');

const canManageProductCommission = (user) =>
  user?.role === 'admin' ||
  hasPermission(user, 'products.manage_commission') ||
  hasPermission(user, 'commissions.manage');

const parseBooleanInput = (value, fallback = false) => {
  if (value === undefined || value === null || value === '') return fallback;
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return value === 1;
  const normalized = String(value).trim().toLowerCase();
  if (['true', '1', 'yes', 'on'].includes(normalized)) return true;
  if (['false', '0', 'no', 'off'].includes(normalized)) return false;
  return fallback;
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

const parseNonNegativeInt = (value, fallback = null) => {
  const number = Number(value);
  return Number.isInteger(number) && number >= 0 ? number : fallback;
};

const parsePagination = (query, defaultLimit = 20) => {
  const page = parsePositiveInt(query.page, 1);
  const limit = Math.min(parsePositiveInt(query.limit, defaultLimit), 100);
  return { page, limit, offset: (page - 1) * limit };
};

const parsePositiveIntList = (value) => {
  const rawValues = Array.isArray(value) ? value : String(value).split(',');
  const numbers = rawValues.map((item) => parseNonNegativeInt(String(item).trim()));
  return numbers.every((n) => n !== null) ? numbers : null;
};

const invalidNumberResponse = (res, parsed) => {
  return res.status(400).json({ success: false, message: parsed.message });
};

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

const isHarvestedProduct = (product) =>
  product?.status === 'harvested' || product?.inventory_status === 'harvested';

const addVisibleBedConstraint = async (whereClause) => {
  const hiddenBeds = await Beds.findAll({
    where: { is_visible: false },
    attributes: ['id'],
    raw: true,
  });
  const hiddenBedIds = hiddenBeds.map((bed) => bed.id);

  if (hiddenBedIds.length === 0) return;

  const visibleBedCondition = {
    [Op.or]: [
      { bed_id: null },
      { bed_id: { [Op.notIn]: hiddenBedIds } },
    ],
  };

  if (!whereClause[Op.and]) whereClause[Op.and] = [];
  whereClause[Op.and].push(visibleBedCondition);
};

const isProductBedVisible = async (product) => {
  if (!product?.bed_id) return true;
  const bed = await Beds.findByPk(product.bed_id, { attributes: ['id', 'is_visible'] });
  return !bed || bed.is_visible !== false;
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
    };
  }

  return {
    approval_status: 'pending',
    approved_by: null,
    approved_at: null,
    rejected_by: null,
    rejected_at: null,
    rejection_reason: null,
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


const getProductTransferLabel = (product) =>
  product?.code || product?.name || product?.slug || (product?.id ? `#${product.id}` : null);

const buildProductTransferSummary = (products, maxItems = 5) => {
  const labels = products.map(getProductTransferLabel).filter(Boolean);
  if (labels.length === 0) return null;

  const visibleLabels = labels.slice(0, maxItems).join(', ');
  const remainingCount = labels.length - maxItems;
  return remainingCount > 0 ? `${visibleLabels} và ${remainingCount} cây khác` : visibleLabels;
};

const sendNotification = async (count, user_receiver, user_sender, productSummary = null) => {
   console.log('Preparing to send transfer notification to user:', user_receiver.full_name || user_receiver.email || user_receiver.phone || 'Người dùng');
  try {
    const notificationTemplate = NotificationService.createNotificationTemplate('TRANSFER_PLANT', {
      toUserName: user_receiver.full_name || user_receiver.email || user_receiver.phone || 'Người dùng',
      toUserId: user_receiver.id,
      count: count,
      productSummary
    });

    if (notificationTemplate) {
      await sendAndPersistToUser(user_sender.id, notificationTemplate);
    }
  } catch (error) {
    console.error('Send plant transfer notification error:', error);
  }
}

const receiveNotification = async (count, user_sender, user_receiver, productSummary = null) => {
  try {
    const notificationTemplate = NotificationService.createNotificationTemplate('RECEIVER_PLANT', {
      fromUserName: user_sender.full_name || user_sender.email || user_sender.phone || 'Người dùng',
      fromUserId: user_sender.id,
      count: count,
      productSummary
    });

    if (notificationTemplate) {
      await sendAndPersistToUser(user_receiver.id, notificationTemplate);
    }
  } catch (error) {
    console.error('Send plant transfer notification error:', error);
  }
}

const getFrontendBaseUrl = () => Common.getFrontendBaseUrl();

const buildProductDetailLink = (product) => {
  const baseUrl = getFrontendBaseUrl();
  if (product?.code) {
    return `${baseUrl}/products/${encodeURIComponent(product.code)}/code`;
  }

  const slugOrId = product?.slug || product?.id;
  if (!slugOrId) return null;

  return `${baseUrl}/products/${encodeURIComponent(String(slugOrId))}`;
};

const generateProductQrDataUrl = async (product, logContext) => {
  const productDetailLink = buildProductDetailLink(product);
  if (!productDetailLink) return null;

  try {
    return await QRCode.toDataURL(productDetailLink, {
      width: 300,
      margin: 2,
      color: { dark: "#10B981", light: "#FFFFFF" },
    });
  } catch (qrErr) {
    console.error(`QR code generation error${logContext ? ` in ${logContext}` : ""}:`, qrErr);
    return null;
  }
};

export const checkAndReserveStock = async (productId, quantity) => {
  const transaction = await sequelize.transaction();
  
  try {
    const product = await Product.findByPk(productId, {
      lock: true,
      transaction
    });
    
    if (!product) {
      await transaction.rollback();
      return { success: false, message: 'Sản phẩm không tồn tại' };
    }
    
    if (product.stock < quantity) {
      await transaction.rollback();
      return { success: false, message: `Sản phẩm ${product.name} không đủ số lượng. Còn lại: ${product.stock}` };
    }
    
    await transaction.commit();
    return { success: true, product };
    
  } catch (error) {
    if (!transaction.finished) await transaction.rollback();
    return { success: false, message: 'Lỗi khi kiểm tra tồn kho' };
  }
};

export const getProductTransferHistory = async (req, res) => {
  try {
    const user_id = req.user?.id;
    if (!user_id) {
      return res.status(401).json({ success: false, message: "Không xác thực user" });
    }
    const { direction = 'sent' } = req.query;
    const { page, limit, offset } = parsePagination(req.query);
    if (!['sent', 'received', 'all'].includes(direction)) {
      return res.status(400).json({ success: false, message: "direction không hợp lệ" });
    }
    let whereClause = {};
    if (direction === 'received') {
      whereClause = { to_user_id: user_id };
    } else if (direction === 'all') {
      whereClause = { [Op.or]: [{ from_user_id: user_id }, { to_user_id: user_id }] };
    } else {
      whereClause = { from_user_id: user_id };
    }
    
    const { count, rows } = await ProductTransfer.findAndCountAll({
      where: whereClause,
      include: [
        { model: Product, attributes: ["id", "name", "slug", "type","images"] },
        { model: User, as: "fromUser", attributes: ["id", "full_name", "email"] },
        { model: User, as: "toUser", attributes: ["id", "full_name", "email"] }
      ],
      order: [["transferred_at", "DESC"]],
      limit,
      offset
    });
    res.json({
      success: true,
      data: {
        history: rows,
        pagination: {
          currentPage: page,
          totalPages: Math.ceil(count / limit),
          totalItems: count,
          itemsPerPage: limit,
        },
      },
    });
  } catch (error) {
    console.error("Get product transfer history error:", error);
    res.status(500).json({ success: false, message: "Lỗi server khi lấy lịch sử chuyển cây" });
  }
};
export const transferMultipleProducts = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const { product_ids, to_user_id } = req.body;
    if (!Array.isArray(product_ids) || !to_user_id) {
      await t.rollback();
      return res.status(400).json({ success: false, message: "Thiếu product_ids (array) hoặc to_user_id" });
    }

    let sender, receiver;
    try {
      sender = await checkValidateUser(req.user.id);
      receiver = await checkValidateUser(to_user_id);
    } catch (validationError) {
      await t.rollback();
      return res.status(400).json({ success: false, message: validationError.message });
    }

    const products = await Product.findAll({ 
      where: { id: product_ids, user_id: req.user.id },
      transaction: t
    });
    if (products.length !== product_ids.length) {
      await t.rollback();
      return res.status(404).json({ success: false, message: "Một hoặc nhiều cây không thuộc quyền sở hữu của bạn" });
    }
    const lockedProducts = products.filter(p => p.is_locked);
    if (lockedProducts.length > 0) {
      await t.rollback();
      return res.status(400).json({ success: false, message: `Có ${lockedProducts.length} cây đang bị khóa, không thể chuyển` });
    }
    const harvestedProducts = products.filter(isHarvestedProduct);
    if (harvestedProducts.length > 0) {
      await t.rollback();
      return res.status(400).json({ success: false, message: `Có ${harvestedProducts.length} cây đã thu hoạch, không thể chuyển` });
    }
    await Product.update(
      { user_id: to_user_id }, 
      { where: { id: product_ids, user_id: req.user.id }, transaction: t }
    );
    await transferProductsServices({
      productIds: product_ids,
      fromUserId: req.user.id,
      toUserId: to_user_id,
      transaction: t,
    });
    const now = new Date();
    const transferLogs = products.map(p => ({
      product_id: p.id,
      from_user_id: req.user.id,
      to_user_id,
      transferred_at: now
    }));
    await ProductTransfer.bulkCreate(transferLogs, { transaction: t });

    await t.commit();

    try {
      const productSummary = buildProductTransferSummary(products);
      sendNotification(products.length, receiver, sender, productSummary);
      receiveNotification(products.length, sender, receiver, productSummary);
    } catch (notifyError) {
      console.error("Transfer multiple products notification error:", notifyError);
    }

    res.json({ success: true, message: `Chuyển ${products.length} cây thành công`, data: product_ids });
  } catch (error) {
    if (!t.finished) await t.rollback();
    console.error("Transfer multiple products error:", error);
    res.status(500).json({ success: false, message: "Lỗi server khi chuyển nhiều cây" });
  }
};
export const transferProduct = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const { product_id, to_user_id } = req.body;
    if (!product_id || !to_user_id) {
      await t.rollback();
      return res.status(400).json({ success: false, message: "Thiếu product_id hoặc to_user_id" });
    }
    let sender, receiver;
    try {
      sender = await checkValidateUser(req.user.id);
      receiver = await checkValidateUser(to_user_id);
    } catch (e) {
      await t.rollback();
      return res.status(400).json({ success: false, message: e.message });
    }

    const product = await Product.findOne({ 
      where: { id: product_id, user_id: req.user.id },
      transaction: t
    });
    if (!product) {
      await t.rollback();
      return res.status(404).json({ success: false, message: "Không tìm thấy sản phẩm hoặc bạn không có quyền chuyển" });
    }
    if (product.is_locked) {
      await t.rollback();
      return res.status(400).json({ success: false, message: "Sản phẩm đang bị khóa, không thể chuyển" });
    }
    if (isHarvestedProduct(product)) {
      await t.rollback();
      return res.status(400).json({ success: false, message: "Cây đã thu hoạch, không thể chuyển" });
    }
    await product.update({ user_id: to_user_id }, { transaction: t });
    await transferProductServices({
      productId: product.id,
      fromUserId: req.user.id,
      toUserId: to_user_id,
      transaction: t,
    });
    await ProductTransfer.create({
      product_id: product.id,
      from_user_id: req.user.id,
      to_user_id,
      transferred_at: new Date()
    }, { transaction: t });

    await t.commit();

    try {
      const productSummary = buildProductTransferSummary([product]);
      sendNotification(1, receiver, sender, productSummary);
      receiveNotification(1, sender, receiver, productSummary);
    } catch (notifyError) {
      console.error("Transfer product notification error:", notifyError);
    }

    res.json({ success: true, message: "Chuyển cây thành công", data: product });
  } catch (error) {
    if (!t.finished) await t.rollback();
    console.error("Transfer product error:", error);
    res.status(500).json({ success: false, message: "Lỗi server khi chuyển cây" });
  }
};
const buildPlantDisplayPricing = (base_price, care_fee, guarantee_fee, { vatPlantPercent, vatCareProtectionPercent }) => {
  const plant_vat = Math.round((Number(base_price) || 0) * (vatPlantPercent / 100));
  const care_vat = Math.round((Number(care_fee) || 0) * (vatCareProtectionPercent / 100));
  const guarantee_vat = Math.round((Number(guarantee_fee) || 0) * (vatCareProtectionPercent / 100));
  const vat_amount = plant_vat + care_vat + guarantee_vat;
  const price_with_services_pretax = (Number(base_price) || 0) + (Number(care_fee) || 0) + (Number(guarantee_fee) || 0);
  return {
    plant_vat,
    care_vat,
    guarantee_vat,
    vat_amount,
    vat_percent_plant: vatPlantPercent,
    vat_percent_care_protection: vatCareProtectionPercent,
    price_with_services_pretax,
    price_with_services: price_with_services_pretax + vat_amount,
  };
};

export const getMyGardenPlants = async (req, res) => {
  try {
    const user_id = req.user?.id;
    if (!user_id) {
      return res.status(401).json({ success: false, message: "Không xác thực user" });
    }
    const { age } = req.query;
    const { page, limit, offset } = parsePagination(req.query, 10);
    const whereClause = {
      user_id,
      is_active: true
    };
    if (age) {
      const parsedAge = parsePositiveInt(age);
      if (!parsedAge) {
        return res.status(400).json({ success: false, message: "age không hợp lệ" });
      }
      whereClause.age = parsedAge;
      whereClause.stock = { [Op.gt]: 0 };
    }
    const { count, rows } = await Product.findAndCountAll({
      where: whereClause,
      limit,
      offset,
      order: [["created_at", "DESC"]],
    });
    const vatPercents = {
      vatPlantPercent: await getVatPlantPercent(),
      vatCareProtectionPercent: await getVatCareProtectionPercent(),
    };
    const productsWithNames = await Promise.all(rows.map(async (product) => {
      let garden_name = null;
      let bed_name = null;
      let cell_number = null;
      let product_services = [];
      let care_histories = [];
      if (product.garden_id) {
        const garden = await Garden.findByPk(product.garden_id, { attributes: ["name"] });
        garden_name = garden ? garden.name : null;
      }
      if (product.bed_id) {
        const bed = await Beds.findByPk(product.bed_id, { attributes: ["name"] });
        bed_name = bed ? bed.name : null;
      }
      if (product.cell_id) {
        const cell = await Cell.findByPk(product.cell_id, { attributes: ["number"] });
        cell_number = cell ? cell.number : null;
      }
      try {
        product_services = await ProductService.findAll({
          where: { product_id: product.id, user_id },
          order: [["created_at", "DESC"]],
          attributes: ["id", "service_type", "start_date", "end_date", "status", "amount_paid"]
        });
      } catch (e) {
        product_services = [];
      }
      try {
        care_histories = await getCareHistoriesForProduct(product);
      } catch (e) {
        care_histories = [];
      }
      const service_fee_total = product_services.reduce((sum, service) => {
        if (!['active', 'extended'].includes(service.status)) return sum;
        return sum + (Number(service.amount_paid) || 0);
      }, 0);
      const static_price = Number(product.price) || 0;
      const dynamic = await getDynamicPrice(product.birth_date)
        || (product.age ? await getDynamicPriceByMonthAge(product.age * 12) : null);
      const base_price = dynamic ? dynamic.basePrice : static_price;
      const month_age = dynamic ? dynamic.monthAge : getPlantMonthAge(product.birth_date);
      const dynamic_care_fee = dynamic ? dynamic.careFee : 0;
      const dynamic_guarantee_fee = dynamic ? dynamic.guaranteeFee : 0;
      const pricing = buildPlantDisplayPricing(base_price, dynamic_care_fee, dynamic_guarantee_fee, vatPercents);
      return {
        ...product.toJSON(),
        base_price,
        month_age,
        current_price: base_price,
        dynamic_care_fee,
        dynamic_guarantee_fee,
        service_fee_total,
        ...pricing,
        garden_name,
        bed_name,
        cell_number,
        product_services,
        care_histories
      };
    }));
    const total_price = rows.reduce((sum, p) => {
      const price = p.price ? Number(p.price) : 0;
      const stock = p.stock ? Number(p.stock) : 1;
      return sum + price * stock;
    }, 0);
    const total_price_with_services = productsWithNames.reduce((sum, p) => {
      const price = Number(p.price_with_services ?? p.price ?? 0);
      const stock = p.stock ? Number(p.stock) : 1;
      return sum + price * stock;
    }, 0);
    res.json({
      success: true,
      data: {
        products: productsWithNames,
        total_price,
        total_price_with_services,
        pagination: {
          currentPage: page,
          totalPages: Math.ceil(count / limit),
          totalItems: count,
          itemsPerPage: limit,
        },
      },
    });
  } catch (error) {
    console.error("Get my garden plants error:", error);
    res.status(500).json({ success: false, message: "Lỗi server khi lấy sản phẩm garden_plant của bạn" });
  }
};
export const getMyPlantDetail = async (req, res) => {
  try {
    const { slug } = req.params;
    const user_id = req.user?.id;
    if (!user_id) {
      return res.status(401).json({ success: false, message: "Không xác thực user" });
    }
    const product = await Product.findOne({ where: { slug, user_id } });
    if (!product) {
      return res.status(404).json({ success: false, message: "Không tìm thấy sản phẩm" });
    }
    let garden_name = null;
    let bed_name = null;
    let cell_number = null;
    if (product.garden_id) {
      const garden = await Garden.findByPk(product.garden_id, { attributes: ["name"] });
      garden_name = garden ? garden.name : null;
    }
    if (product.bed_id) {
      const bed = await Beds.findByPk(product.bed_id, { attributes: ["name"] });
      bed_name = bed ? bed.name : null;
    }
    if (product.cell_id) {
      const cell = await Cell.findByPk(product.cell_id, { attributes: ["number"] });
      cell_number = cell ? cell.number : null;
    }
    let product_services = [];
    let care_histories = [];
    try {
      product_services = await ProductService.findAll({
        where: { product_id: product.id, user_id },
        order: [["created_at", "DESC"]],
        attributes: ['id', "service_type", "start_date", "end_date", "status", 'amount_paid']
      });
    } catch (e) {
      product_services = [];
    }
    try {
      care_histories = await getCareHistoriesForProduct(product);
    } catch (e) {
      care_histories = [];
    }
    const product_detail_qr = await generateProductQrDataUrl(product, "my-plants detail");
    const service_fee_total = product_services.reduce((sum, service) => {
      if (!['active', 'extended'].includes(service.status)) return sum;
      return sum + (Number(service.amount_paid) || 0);
    }, 0);
    const static_price = Number(product.price) || 0;
    const dynamic = await getDynamicPrice(product.birth_date)
      || (product.age ? await getDynamicPriceByMonthAge(product.age * 12) : null);
    const base_price = dynamic ? dynamic.basePrice : static_price;
    const month_age = dynamic ? dynamic.monthAge : getPlantMonthAge(product.birth_date);
    const dynamic_care_fee = dynamic ? dynamic.careFee : 0;
    const dynamic_guarantee_fee = dynamic ? dynamic.guaranteeFee : 0;
    const pricing = buildPlantDisplayPricing(base_price, dynamic_care_fee, dynamic_guarantee_fee, {
      vatPlantPercent: await getVatPlantPercent(),
      vatCareProtectionPercent: await getVatCareProtectionPercent(),
    });
    res.json({
      success: true,
      data: {
        ...product.toJSON(),
        base_price,
        month_age,
        current_price: base_price,
        dynamic_care_fee,
        dynamic_guarantee_fee,
        service_fee_total,
        ...pricing,
        garden_name,
        bed_name,
        cell_number,
        product_services,
        care_histories,
        product_detail_qr
      },
    });
  } catch (error) {
    console.error("Get my plant detail error:", error);
    res.status(500).json({ success: false, message: "Lỗi server khi lấy chi tiết cây của tôi" });
  }
};

export const harvestMyPlant = async (req, res) => {
  const transaction = await sequelize.transaction();
  try {
    const { id } = req.params;
    const {
      customer_name,
      customer_phone,
      customer_email,
      shipping_address,
      shipping_fee = 0,
      note,
    } = req.body;

    if (!customer_name || !customer_phone || !shipping_address) {
      await transaction.rollback();
      return res.status(400).json({
        success: false,
        message: 'Vui lòng nhập họ tên, số điện thoại và địa chỉ nhận cây',
      });
    }

    const product = await Product.findOne({
      where: { id, user_id: req.user.id, is_active: true },
      transaction,
      lock: true,
    });

    if (!product) {
      await transaction.rollback();
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy cây hoặc bạn không có quyền thu hoạch',
      });
    }

    if ((Number(product.age) || 0) < 4) {
      await transaction.rollback();
      return res.status(400).json({
        success: false,
        message: 'Chỉ cây từ 4 tuổi trở lên mới được thu hoạch',
      });
    }

    if (product.status === 'harvested' || product.inventory_status === 'harvested') {
      await transaction.rollback();
      return res.status(400).json({
        success: false,
        message: 'Cây này đã được thu hoạch trước đó',
      });
    }

    if (product.is_locked) {
      await transaction.rollback();
      return res.status(400).json({
        success: false,
        message: 'Cây đang bị khóa, không thể thu hoạch',
      });
    }

    const normalizedShippingFee = Math.max(0, Number(shipping_fee) || 0);
    const orderNo = `HAR${Date.now()}${Math.floor(Math.random() * 1000)}`;
    const order = await Order.create({
      user_id: req.user.id,
      type: 'product',
      order_no: orderNo,
      status: 'pending',
      delivery_status: 'preparing',
      total_amount: normalizedShippingFee,
      shipping_fee: normalizedShippingFee,
      customer_name,
      customer_phone,
      customer_email: customer_email || null,
      shipping_address,
      note: note || `Yêu cầu thu hoạch cây ${product.code || product.name}`,
      created_at: new Date(),
    }, { transaction });

    const orderItem = await OrderItem.create({
      order_id: order.id,
      product_id: product.id,
      source_product_id: product.id,
      quantity: 1,
      unit_price: 0,
      total_price: 0,
    }, { transaction });

    await product.update({
      status: 'harvested',
      inventory_status: 'harvested',
      is_locked: true,
      updated_at: new Date(),
    }, { transaction });

    await transaction.commit();

    try {
      const template = NotificationService.createNotificationTemplate('OTHER', {
        type: 'HARVEST_REQUEST',
        title: '🌿 Yêu cầu thu hoạch đã được tạo',
        body: `Cây ${product.code || product.name} đã chuyển sang trạng thái đã thu hoạch. Mã đơn giao cây: #${order.order_no}`,
        details: [
          { label: 'Cây', value: String(product.code || product.name || product.id) },
          { label: 'Đơn giao cây', value: `#${order.order_no}` },
          { label: 'Người nhận', value: String(customer_name) },
          { label: 'SĐT', value: String(customer_phone) },
          { label: 'Địa chỉ', value: String(shipping_address) },
          { label: 'Phí giao', value: String(normalizedShippingFee) },
          { label: 'Trạng thái', value: 'Đang chuẩn bị' },
        ],
      });
      await sendAndPersistToUser(req.user.id, template, {
        type: 'HARVEST_REQUEST',
        product_id: product.id,
        product_code: product.code,
        product_name: product.name,
        order_id: order.id,
        order_no: order.order_no,
        amount: normalizedShippingFee,
      });
    } catch (notifyError) {
      console.error('Harvest notification error:', notifyError);
    }

    return res.status(201).json({
      success: true,
      message: 'Tạo yêu cầu thu hoạch thành công',
      data: {
        product_id: product.id,
        status: 'harvested',
        order,
        order_item: orderItem,
      },
    });
  } catch (error) {
    if (!transaction.finished) await transaction.rollback();
    console.error('Harvest plant error:', error);
    return res.status(500).json({
      success: false,
      message: 'Lỗi server khi tạo yêu cầu thu hoạch',
    });
  }
};
export const getProductBySlug = async (req, res) => {
  try {
    const { slug } = req.params;
    const product = await Product.findOne({
      where: { slug, is_active: true, approval_status: 'approved', parent_product_id: null },
    });
    if (!product) {
      return res.status(404).json({ success: false, message: "Không tìm thấy sản phẩm" });
    }

    if (!(await isProductBedVisible(product))) {
      return res.status(404).json({ success: false, message: "Không tìm thấy sản phẩm" });
    }

    const dynamic = await getDynamicPrice(product.birth_date)
      || (product.age ? await getDynamicPriceByMonthAge(product.age * 12) : null);
    const static_price = Number(product.price ?? 0);
    const base_price = dynamic ? dynamic.basePrice : static_price;
    const month_age = dynamic ? dynamic.monthAge : getPlantMonthAge(product.birth_date);
    const dynamic_care_fee = dynamic ? dynamic.careFee : 0;
    const dynamic_guarantee_fee = dynamic ? dynamic.guaranteeFee : 0;
    const yearNum = month_age ? Math.ceil(month_age / 12) : (product.age || 1);

    let fee_options = null;
    let provider_name = null;
    if (dynamic && (dynamic_care_fee > 0 || dynamic_guarantee_fee > 0)) {
      fee_options = {
        care_fees: dynamic_care_fee > 0 ? [{
          id: 1, age: yearNum, fee_type: 'care', years: 1,
          price: dynamic_care_fee, discount_percent: '0', is_active: true,
        }] : [],
        insurance_fees: dynamic_guarantee_fee > 0 ? [{
          id: 2, age: yearNum, fee_type: 'insurance', years: 1,
          price: dynamic_guarantee_fee, discount_percent: '0', is_active: true,
        }] : [],
      };
    } else if (product.age) {
      fee_options = await getGroupedFeeOptionsForProduct(product);
    }

    if (product.user_id) {
      const user = await User.findByPk(product.user_id, { attributes: ["full_name"] });
      provider_name = user ? user.full_name : null;
    }

    const qr_code_base64 = await generateProductQrDataUrl(product, "product by slug");
    const care_histories = await getCareHistoriesForProduct(product, {
      includeProductScoped: false,
    });

    const productWithFeeOptions = {
      ...product.toJSON(),
      price: base_price,
      base_price,
      month_age,
      dynamic_care_fee,
      dynamic_guarantee_fee,
      care_fee_per_year: dynamic_care_fee || undefined,
      insurance_fee_per_year: dynamic_guarantee_fee || undefined,
      fee_options,
      provider_name,
      care_histories,
      qr_code_base64
    };
    const fieldsToRemove = [
      "user_id", "bed_id", "garden_id", "cell_id", "category_id",
      "camera_url", "camera_username", "camera_password","is_active","import_price"
    ];
    fieldsToRemove.forEach(field => delete productWithFeeOptions[field]);

    res.json({ success: true, data: productWithFeeOptions });
  } catch (error) {
    console.error("Get product by slug error:", error);
    res.status(500).json({ success: false, message: "Lỗi server khi lấy sản phẩm theo slug" });
  }
};
export const getProducts = async (req, res) => {
  try {

  const { search, type, is_active, category_id, slug, garden_id, age, age_min, age_max, include_children } = req.query;
  const { page, limit, offset } = parsePagination(req.query, 10);

  const providerAdminUsers = await User.findAll({
    where: { role: { [Op.in]: ['provider', 'admin'] } },
    attributes: ['id']
  });
  const providerAdminUserIds = providerAdminUsers.map(u => u.id);

  const whereClause = { 
    is_active: true,
    approval_status: 'approved',
    stock: { [Op.gt]: 0 },
    user_id: { [Op.in]: providerAdminUserIds }
  };
  await addVisibleBedConstraint(whereClause);
  applyTemplateProductFilter(whereClause, include_children === 'true');
  if (garden_id) {
    const parsedGardenId = parsePositiveInt(garden_id);
    if (!parsedGardenId) {
      return res.status(400).json({ success: false, message: "garden_id không hợp lệ" });
    }
    whereClause.garden_id = parsedGardenId;
  }
  if (slug) {
    whereClause.slug = { [Op.like]: `%${slug}%` };
  }
  if (category_id) {
    const parsedCategoryId = parsePositiveInt(category_id);
    if (!parsedCategoryId) {
      return res.status(400).json({ success: false, message: "category_id không hợp lệ" });
    }
    whereClause.category_id = parsedCategoryId;
  }
  if (type) {
    whereClause.type = type;
  }
  if (age || age_min || age_max) {
    let ageFilter = {};
    if (age) {
      const ageArray = parsePositiveIntList(age);
      if (!ageArray) {
        return res.status(400).json({ success: false, message: "age không hợp lệ" });
      }
      ageFilter[Op.in] = ageArray;
    }
    if (age_min) {
      const parsedAgeMin = parsePositiveInt(age_min);
      if (!parsedAgeMin) {
        return res.status(400).json({ success: false, message: "age_min không hợp lệ" });
      }
      ageFilter[Op.gte] = parsedAgeMin;
    }
    if (age_max) {
      const parsedAgeMax = parsePositiveInt(age_max);
      if (!parsedAgeMax) {
        return res.status(400).json({ success: false, message: "age_max không hợp lệ" });
      }
      ageFilter[Op.lte] = parsedAgeMax;
    }
    whereClause.age = ageFilter;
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

    const { count, rows } = await Product.findAndCountAll({
      where: whereClause,
      limit,
      offset,
      order: [["created_at", "DESC"]],
    });


    const fieldsToRemove = [
      "user_id", "bed_id", "garden_id", "cell_id", "category_id",
      "camera_url", "camera_username", "camera_password","is_active","import_price"
    ];
    const productsWithNames = await Promise.all(rows.map(async (product) => {
      let garden_name = null;
      let bed_name = null;
      let cell_number  = null;
      if (product.garden_id) {
        const garden = await Garden.findByPk(product.garden_id, { attributes: ["name"] });
        garden_name = garden ? garden.name : null;
      }
      if (product.bed_id) {
        const bed = await Beds.findByPk(product.bed_id, { attributes: ["name"] });
        bed_name = bed ? bed.name : null;
      }
      if (product.cell_id) {
        const cell = await Cell.findByPk(product.cell_id, { attributes: ["number"] });
        cell_number = cell ? cell.number : null;
      }
      const dynamic = await getDynamicPrice(product.birth_date)
        || (product.age ? await getDynamicPriceByMonthAge(product.age * 12) : null);
      const static_price = Number(product.price ?? 0);
      const base_price = dynamic ? dynamic.basePrice : static_price;
      const month_age = dynamic ? dynamic.monthAge : getPlantMonthAge(product.birth_date);
      const dynamic_care_fee = dynamic ? dynamic.careFee : 0;
      const dynamic_guarantee_fee = dynamic ? dynamic.guaranteeFee : 0;
      const yearNum = month_age ? Math.ceil(month_age / 12) : (product.age || 1);

      let fee_options = null;
      if (dynamic && (dynamic_care_fee > 0 || dynamic_guarantee_fee > 0)) {
        fee_options = {
          care_fees: dynamic_care_fee > 0 ? [{
            id: 1, age: yearNum, fee_type: 'care', years: 1,
            price: dynamic_care_fee, discount_percent: '0', is_active: true,
          }] : [],
          insurance_fees: dynamic_guarantee_fee > 0 ? [{
            id: 2, age: yearNum, fee_type: 'insurance', years: 1,
            price: dynamic_guarantee_fee, discount_percent: '0', is_active: true,
          }] : [],
        };
      } else if (product.age) {
        fee_options = await getGroupedFeeOptionsForProduct(product);
      }

      let provider_name = null;
      if (product.user_id) {
        const user = await User.findByPk(product.user_id, { attributes: ["full_name"] });
        provider_name = user ? user.full_name : null;
      }
      const productObj = {
        ...product.toJSON(),
        price: base_price,
        base_price,
        month_age,
        dynamic_care_fee,
        dynamic_guarantee_fee,
        care_fee_per_year: dynamic_care_fee || undefined,
        insurance_fee_per_year: dynamic_guarantee_fee || undefined,
        garden_name,
        bed_name,
        cell_number,
        fee_options,
        provider_name
      };
      fieldsToRemove.forEach(field => delete productObj[field]);
      return productObj;
    }));

    res.json({
      success: true,
      data: {
        products: productsWithNames,
        pagination: {
          currentPage: page,
          totalPages: Math.ceil(count / limit),
          totalItems: count,
          itemsPerPage: limit,
        },
      },
    });
  } catch (error) {
    console.error("Get products error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi lấy danh sách sản phẩm",
    });
  }
};
export const getProductByCode = async (req, res) => {
  try {
    const { code } = req.params;

    const product = await Product.findOne({
      where: { code, is_active: true, approval_status: 'approved' },
    });

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy sản phẩm",
      });
    }
    let garden_name = null;
    let bed_name = null;
    let cell_number = null;
    if (product.garden_id) {
      const garden = await Garden.findByPk(product.garden_id, { attributes: ["name"] });
      garden_name = garden ? garden.name : null;
    }
    if (product.bed_id) {
      const bed = await Beds.findByPk(product.bed_id, { attributes: ["name"] });
      bed_name = bed ? bed.name : null;
    }
    if (product.cell_id) {
      const cell = await Cell.findByPk(product.cell_id, { attributes: ["number"] });
      cell_number = cell ? cell.number : null;
    }
    let product_services = [];
    let care_histories = [];
    try {
      product_services = await ProductService.findAll({
        where: { product_id: product.id },
        order: [["created_at", "DESC"]],
        attributes: ["service_type", "start_date", "end_date", "status"]
      });
    } catch (e) {
      product_services = [];
    }
    try {
      care_histories = await getCareHistoriesForProduct(product);
    } catch (e) {
      care_histories = [];
    }
    const product_detail_qr = await generateProductQrDataUrl(product, "plant details by code");
    res.json({
      success: true,
      data: {
        ...product.toJSON(),
        garden_name,
        bed_name,
        cell_number,
        product_services,
        care_histories,
        product_detail_qr
      },
    });
  } catch (error) {
    console.error("Get product by code error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi lấy thông tin sản phẩm",
    });
  }
}
export const getProductByAdmin = async (req, res) => {
  try {
  const { search, type, is_active, category_id, slug, approval_status, include_children } = req.query;
    const { page, limit, offset } = parsePagination(req.query, 10);

  const whereClause = {};
  applyTemplateProductFilter(whereClause, include_children === 'true');
  if (slug) {
    whereClause.slug = { [Op.like]: `%${slug}%` };
  }
    if (category_id) {
      const parsedCategoryId = parsePositiveInt(category_id);
      if (!parsedCategoryId) {
        return res.status(400).json({ success: false, message: "category_id không hợp lệ" });
      }
      whereClause.category_id = parsedCategoryId;
    }

    if (search) {
      whereClause[Op.or] = [
        { name: { [Op.like]: `%${search}%` } },
        { description: { [Op.like]: `%${search}%` } },
      ];
    }

    if (type) {
      whereClause.type = type;
    }

    if (is_active !== undefined) {
      whereClause.is_active = is_active === 'true';
    }
    applyApprovalFilter(whereClause, approval_status);

    const { count, rows } = await Product.findAndCountAll({
      where: whereClause,
      limit,
      offset,
      order: [["created_at", "DESC"]],
    });

    const productsWithNames = await Promise.all(rows.map(async (product) => {
      let garden_name = null;
      let bed_name = null;
      let cell_number  = null;
      if (product.garden_id) {
        const garden = await Garden.findByPk(product.garden_id, { attributes: ["name"] });
        garden_name = garden ? garden.name : null;
      }
      if (product.bed_id) {
        const bed = await Beds.findByPk(product.bed_id, { attributes: ["name"] });
        bed_name = bed ? bed.name : null;
      }
      if (product.cell_id) {
        const cell = await Cell.findByPk(product.cell_id, { attributes: ["number"] });
        cell_number = cell ? cell.number : null;
      }
      return {
        ...product.toJSON(),
        garden_name,
        bed_name,
        cell_number,
      };
    }));

    res.json({
      success: true,
      data: {
        products: productsWithNames,
        pagination: {
          currentPage: page,
          totalPages: Math.ceil(count / limit),
          totalItems: count,
          itemsPerPage: limit,
        },
      },
    });
  } catch (error) {
    console.error("Get products error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi lấy danh sách sản phẩm",
    });
  }
};

export const getProductsByProvider = async (req, res) => {
    try {
        const { search, type, is_active, approval_status, include_children } = req.query;
        const { page, limit, offset } = parsePagination(req.query, 10);
        const whereClause = { user_id: req.user.id };
        applyTemplateProductFilter(whereClause, include_children === 'true');
        
        if (search) {
            whereClause[Op.or] = [
                { name: { [Op.like]: `%${search}%` } },
                { description: { [Op.like]: `%${search}%` } },
            ];
        }
        
        if (type) {
            whereClause.type = type;
        }
        
        if (is_active !== undefined) {
            whereClause.is_active = is_active === 'true';
        }
        applyApprovalFilter(whereClause, approval_status);
        
        const { count, rows } = await Product.findAndCountAll({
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
        console.error("Get products by provider error:", error);
        res.status(500).json({
            success: false,
            message: "Lỗi server khi lấy danh sách sản phẩm của nhà cung cấp",
        });
    }
};

export const getOneProductByProvider = async (req, res) => {
  try {
    const { id } = req.params;

    const whereClause = { id, user_id: req.user.id };
   
    const product = await Product.findOne({ where: whereClause });

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy sản phẩm",
      });
    }

    res.json({
      success: true,
      data: product,
    });
  } catch (error) {
    console.error("Get product by ID error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi lấy thông tin sản phẩm",
    });
  }
};

export const getProductById = async (req, res) => {
  try {
    const { id } = req.params;

    const whereClause = { id };

    const userRole = req.user?.role;
    if (userRole !== 'admin') {
      whereClause.is_active = true;
    }

    const product = await Product.findOne({ where: whereClause });

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy sản phẩm",
      });
    }

    res.json({
      success: true,
      data: product,
    });
  } catch (error) {
    console.error("Get product by ID error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi lấy thông tin sản phẩm",
    });
  }
};
const generateUniqueSlug = async (baseName, baseSlug, count) => {
  const existingProducts = await Product.findAll({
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
export const createProduct = async (req, res) => {
  try {
    const {
      name,
      name_en,
      description,
      description_en,
      type='garden_plant',
      price,
      import_price,
      stock,
      is_active = true,
      status,
      birth_date,
      camera_url,
      camera_username,
      camera_password,
      commission_percent
    } = req.body;

    if (!name || !status || !birth_date) {
      return res.status(400).json({
        success: false,
        message: "Tên sản phẩm, trạng thái và ngày sinh là bắt buộc",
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

    const parsedPrice = parseOptionalNumber(price, "Giá", { integer: true });
    if (!parsedPrice.valid) return invalidNumberResponse(res, parsedPrice);

    const parsedImportPrice = parseOptionalNumber(import_price, "Giá nhập", { integer: true });
    if (!parsedImportPrice.valid) return invalidNumberResponse(res, parsedImportPrice);

    const parsedStock = parseOptionalNumber(stock, "Tồn kho", { integer: true });
    if (!parsedStock.valid) return invalidNumberResponse(res, parsedStock);

    const parsedCommissionPercent = parseOptionalNumber(commission_percent, "Phần trăm hoa hồng", { max: 100 });
    if (!parsedCommissionPercent.valid) return invalidNumberResponse(res, parsedCommissionPercent);

    let finalStock = parsedStock.value ?? 0;

    let ageInt = null;
    if (birth_date) {
      const birth = new Date(birth_date);
      if (Number.isNaN(birth.getTime())) {
        return res.status(400).json({ success: false, message: "Ngày sinh không hợp lệ" });
      }
      const now = new Date();
      let years = now.getFullYear() - birth.getFullYear();
      if (
        now.getMonth() < birth.getMonth() ||
        (now.getMonth() === birth.getMonth() && now.getDate() < birth.getDate())
      ) {
        years--;
      }
      ageInt = years < 1 ? 1 : years;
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

      if (ageInt !== null) {
        const bedWhereClause = { age: ageInt };
        if (status) bedWhereClause.status = status;
        if (birth_date) bedWhereClause.birth_date = birth_date;

        const beds = await Beds.findAll({ where: bedWhereClause });
        const bedIds = beds.map(b => b.id);
        if (bedIds.length === 0) {
          const conditions = [];
          conditions.push(`tuổi ${ageInt}`);
          if (status) conditions.push(`trạng thái ${status}`);
          if (birth_date) conditions.push(`ngày sinh ${birth_date}`);
          return res.status(400).json({
            success: false,
            message: `Không có luống nào phù hợp với ${conditions.join(', ')}`
          });
        }
        const totalCells = await Cell.count({ where: { bed_id: { [Op.in]: bedIds } } });
        const usedCells = await Product.count({
          where: {
            cell_id: { [Op.not]: null },
            is_active: true,
            bed_id: { [Op.in]: bedIds }
          }
        });
        const availableCells = totalCells - usedCells;
        if (finalStock > availableCells) {
          const conditions = [];
          conditions.push(`tuổi ${ageInt}`);
          if (status) conditions.push(`trạng thái ${status}`);
          if (birth_date) conditions.push(`ngày sinh ${birth_date}`);
          return res.status(400).json({
            success: false,
            message: `Không đủ ô để trồng cây có ${conditions.join(', ')}. Số ô trống phù hợp: ${availableCells}`
          });
        }
      } else {
        const totalCells = await Cell.count();
        const totalActiveProducts = await Product.count({ 
          where: { 
            is_active: true, 
            cell_id: { [Op.not]: null } 
          } 
        });
        if (totalActiveProducts + finalStock > totalCells) {
          return res.status(400).json({
            success: false,
            message: `Không thể tạo sản phẩm. Tổng số lượng sản phẩm (${totalActiveProducts + finalStock}) vượt quá số ô có sẵn (${totalCells}).`
          });
        }
      }
    

    const initialApprovalFields = getInitialApprovalFields(req.user);
    const productData = {
      name,
      name_en: name_en || null,
      slug,
      description,
      description_en: description_en || null,
      type,
      price: parsedPrice.value ?? 0,
      stock: finalStock,
      age: ageInt,
      images: imageUrls.length ? imageUrls : null,
      is_active: canApproveProducts(req.user) ? parseBooleanInput(is_active, true) : false,
      import_price: parsedImportPrice.value ?? 0,
      status: status || null,
      birth_date: birth_date || null,
      camera_url: camera_url || null,
      camera_username: camera_username || null,
      camera_password: camera_password || null,
      user_id: req.user.id,
      ...initialApprovalFields,
      garden_id: null,
      bed_id: null,
      cell_id: null,
      commission_percent: canManageProductCommission(req.user) && parsedCommissionPercent.value !== undefined
        ? parsedCommissionPercent.value
        : null
    };

    const product = await Product.create(productData);

    res.status(201).json({
      success: true,
      message: "Tạo sản phẩm thành công",
      data: product,
    });
  } catch (error) {
    console.error("Create product error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi tạo sản phẩm",
    });
  }
};

export const updateProduct = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      name,
      name_en,
      slug,
      description,
      description_en,
      price,
      import_price,
      stock,
      images,
      is_active,
      status,
      birth_date,
      camera_url,
      camera_username,
      camera_password,
      garden_id,
      bed_id,
      cell_id,
      commission_percent
    } = req.body;

    const whereClause = { id };
    if (req.user.role === 'provider') {
      whereClause.user_id = req.user.id;
    }

    const product = await Product.findOne({ where: whereClause });
    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy sản phẩm",
      });
    }

    const parsedPrice = parseOptionalNumber(price, "Giá", { integer: true });
    if (!parsedPrice.valid) return invalidNumberResponse(res, parsedPrice);

    const parsedImportPrice = parseOptionalNumber(import_price, "Giá nhập", { integer: true });
    if (!parsedImportPrice.valid) return invalidNumberResponse(res, parsedImportPrice);

    const parsedStock = parseOptionalNumber(stock, "Tồn kho", { integer: true });
    if (!parsedStock.valid) return invalidNumberResponse(res, parsedStock);

    const parsedGardenId = parseOptionalNumber(garden_id, "Vườn", { integer: true, min: 1 });
    if (!parsedGardenId.valid) return invalidNumberResponse(res, parsedGardenId);

    const parsedBedId = parseOptionalNumber(bed_id, "Luống", { integer: true, min: 1 });
    if (!parsedBedId.valid) return invalidNumberResponse(res, parsedBedId);

    const parsedCellId = parseOptionalNumber(cell_id, "Ô trồng", { integer: true, min: 1 });
    if (!parsedCellId.valid) return invalidNumberResponse(res, parsedCellId);

    const parsedCommissionPercent = parseOptionalNumber(commission_percent, "Phần trăm hoa hồng", { max: 100 });
    if (!parsedCommissionPercent.valid) return invalidNumberResponse(res, parsedCommissionPercent);

    if (parsedCellId.value !== undefined) {
      const existing = await Product.findOne({ 
        where: { 
          cell_id: parsedCellId.value, 
          is_active: true,
          id: { [Op.ne]: product.id }
        } 
      });
      if (existing) {
        return res.status(400).json({
          success: false,
          message: 'Mỗi ô (cell) chỉ được chứa 1 sản phẩm đang hoạt động!'
        });
      }
    }

    let newStock = parsedStock.value !== undefined ? parsedStock.value : Number(product.stock || 0);
    let newStatus = status !== undefined ? status : product.status;
    let newBirthDate = birth_date !== undefined ? birth_date : product.birth_date;

    let newAge = product.age;
    if (newBirthDate) {
      const birth = new Date(newBirthDate);
      const now = new Date();
      let years = now.getFullYear() - birth.getFullYear();
      if (
        now.getMonth() < birth.getMonth() ||
        (now.getMonth() === birth.getMonth() && now.getDate() < birth.getDate())
      ) {
        years--;
      }
      newAge = years >= 1 ? years : 1;
    }
      if (newAge) {
        const bedWhereClause = { age: newAge };
        if (newStatus) bedWhereClause.status = newStatus;
        if (newBirthDate) bedWhereClause.birth_date = newBirthDate;

        const beds = await Beds.findAll({ where: bedWhereClause });
        const bedIds = beds.map(b => b.id);
        if (bedIds.length === 0) {
          const conditions = [];
          conditions.push(`tuổi ${newAge}`);
          if (newStatus) conditions.push(`trạng thái ${newStatus}`);
          if (newBirthDate) conditions.push(`ngày sinh ${newBirthDate}`);
          return res.status(400).json({
            success: false,
            message: `Không có luống nào phù hợp với ${conditions.join(', ')}`
          });
        }
        const totalCells = await Cell.count({ where: { bed_id: { [Op.in]: bedIds } } });
        const usedCells = await Product.count({
          where: {
            cell_id: { [Op.not]: null },
            is_active: true,
            bed_id: { [Op.in]: bedIds },
            id: { [Op.ne]: product.id }
          }
        });
        let availableCells = totalCells - usedCells;
        if (product.cell_id && bedIds.includes(product.bed_id)) {
          availableCells += 1;
        }
        if (newStock > availableCells) {
          const conditions = [];
          conditions.push(`tuổi ${newAge}`);
          if (newStatus) conditions.push(`trạng thái ${newStatus}`);
          if (newBirthDate) conditions.push(`ngày sinh ${newBirthDate}`);
          return res.status(400).json({
            success: false,
            message: `Không đủ ô để trồng cây có ${conditions.join(', ')}. Số ô trống phù hợp: ${availableCells}`
          });
        }
      } else {
        const totalCells = await Cell.count();
        const totalActiveProducts = await Product.count({ 
          where: { 
            is_active: true, 
            cell_id: { [Op.not]: null },
            id: { [Op.ne]: product.id }
          } 
        });
        let availableCells = totalCells - totalActiveProducts;
        if (product.cell_id) availableCells += 1;
        if (newStock > availableCells) {
          return res.status(400).json({
            success: false,
            message: `Không thể cập nhật sản phẩm. Số lượng vượt quá số ô có sẵn (${availableCells}).`
          });
        }
      }
    

    if (commission_percent !== undefined && !canManageProductCommission(req.user)) {
      return res.status(403).json({
        success: false,
        message: "Bạn không có quyền chỉnh hoa hồng sản phẩm",
      });
    }

    if (is_active !== undefined && !canManageProductVisibility(req.user)) {
      return res.status(403).json({
        success: false,
        message: "Bạn không có quyền bật/tắt hiển thị sản phẩm",
      });
    }

    const updateData = {};
  if (name !== undefined) updateData.name = name;
  if (name_en !== undefined) updateData.name_en = name_en || null;
  if (description_en !== undefined) updateData.description_en = description_en || null;
  if (slug !== undefined) updateData.slug = slug;
  if (description !== undefined) updateData.description = description;  
  if (parsedPrice.value !== undefined) updateData.price = parsedPrice.value;
  if (parsedImportPrice.value !== undefined) updateData.import_price = parsedImportPrice.value;
  if (parsedStock.value !== undefined) updateData.stock = parsedStock.value;
  updateData.age = newAge;
  if (status !== undefined) updateData.status = status;
  if (birth_date !== undefined) updateData.birth_date = birth_date;
  if (camera_url !== undefined) updateData.camera_url = camera_url;
  if (camera_username !== undefined) updateData.camera_username = camera_username;
  if (camera_password !== undefined) updateData.camera_password = camera_password;
  if (garden_id !== undefined) updateData.garden_id = parsedGardenId.value ?? null;
  if (bed_id !== undefined) updateData.bed_id = parsedBedId.value ?? null;
  if (cell_id !== undefined) updateData.cell_id = parsedCellId.value ?? null;
    if (parsedCommissionPercent.value !== undefined) updateData.commission_percent = parsedCommissionPercent.value;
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
  if (is_active !== undefined) updateData.is_active = parseBooleanInput(is_active, product.is_active);

  const approvalSensitiveFields = [
    name,
    slug,
    description,
    price,
    import_price,
    stock,
    status,
    birth_date,
    camera_url,
    camera_username,
    camera_password,
    garden_id,
    bed_id,
    cell_id,
    commission_percent,
  ];
  const shouldResetApproval =
    !canApproveProducts(req.user) &&
    (approvalSensitiveFields.some((value) => value !== undefined) || imageUrls.length > 0);

  if (shouldResetApproval) {
    Object.assign(updateData, getUpdateApprovalFields(req.user));
  }
  updateData.updated_at = new Date();

    await product.update(updateData);

    res.json({
      success: true,
      message: "Cập nhật sản phẩm thành công",
      data: product,
    });
  } catch (error) {
    console.error("Update product error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi cập nhật sản phẩm",
    });
  }
};

export const updateProductApproval = async (req, res) => {
  try {
    const { id } = req.params;
    const { approval_status, rejection_reason } = req.body;

    if (!canApproveProducts(req.user)) {
      return res.status(403).json({
        success: false,
        message: "Bạn không có quyền duyệt sản phẩm",
      });
    }

    if (!isValidApprovalStatus(approval_status) || approval_status === 'pending') {
      return res.status(400).json({
        success: false,
        message: "Trạng thái duyệt không hợp lệ",
      });
    }

    const product = await Product.findByPk(id);
    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy sản phẩm",
      });
    }

    const now = new Date();
    const updateData = {
      approval_status,
      updated_at: now,
    };

    if (approval_status === 'approved') {
      Object.assign(updateData, {
        is_active: true,
        approved_by: req.user.id,
        approved_at: now,
        rejected_by: null,
        rejected_at: null,
        rejection_reason: null,
      });
    } else {
      Object.assign(updateData, {
        is_active: false,
        approved_by: null,
        approved_at: null,
        rejected_by: req.user.id,
        rejected_at: now,
        rejection_reason: rejection_reason || null,
      });
    }

    await product.update(updateData);

    if (!product.parent_product_id) {
      await Product.update(updateData, {
        where: { parent_product_id: product.id },
      });
      await syncParentStock(product.id);
    }

    return res.json({
      success: true,
      message: approval_status === 'approved' ? "Đã duyệt sản phẩm" : "Đã từ chối sản phẩm",
      data: product,
    });
  } catch (error) {
    console.error("Update product approval error:", error);
    return res.status(500).json({
      success: false,
      message: "Lỗi server khi cập nhật trạng thái duyệt sản phẩm",
    });
  }
};

export const deleteProduct = async (req, res) => {
  try {
    const { id } = req.params;

    const whereClause = { id };
    if (req.user.role === 'provider') {
      whereClause.user_id = req.user.id;
    }
    const product = await Product.findOne({ where: whereClause });
    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy sản phẩm",
      });
    }

      await ProductService.destroy({ where: { product_id: product.id } });
    await ProductTransfer.destroy({ where: { product_id: product.id } });

    await product.destroy();

    res.json({
      success: true,
      message: "Xóa sản phẩm thành công",
    });
  } catch (error) {
    console.error("Delete product error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi xóa sản phẩm",
    });
  }
};
export const getProductTransferHistoryAdmin = async (req, res) => {
  try {
    const { from_user_id, to_user_id, product_id } = req.query;
    const { page, limit, offset } = parsePagination(req.query);
    const whereClause = {};
    if (from_user_id) {
      const fromUserId = parsePositiveInt(from_user_id);
      if (!fromUserId) return res.status(400).json({ success: false, message: "from_user_id không hợp lệ" });
      whereClause.from_user_id = fromUserId;
    }
    if (to_user_id) {
      const toUserId = parsePositiveInt(to_user_id);
      if (!toUserId) return res.status(400).json({ success: false, message: "to_user_id không hợp lệ" });
      whereClause.to_user_id = toUserId;
    }
    if (product_id) {
      const productId = parsePositiveInt(product_id);
      if (!productId) return res.status(400).json({ success: false, message: "product_id không hợp lệ" });
      whereClause.product_id = productId;
    }

    const { count, rows } = await ProductTransfer.findAndCountAll({
      where: whereClause,
      include: [
        { model: Product, attributes: ["id", "name", "slug", "type", "images"] },
        { model: User, as: "fromUser", attributes: ["id", "full_name", "email"] },
        { model: User, as: "toUser", attributes: ["id", "full_name", "email"] }
      ],
      order: [["transferred_at", "DESC"]],
      limit,
      offset
    });
    res.json({
      success: true,
      data: {
        history: rows,
        pagination: {
          currentPage: page,
          totalPages: Math.ceil(count / limit),
          totalItems: count,
          itemsPerPage: limit,
        },
      },
    });
  } catch (error) {
    console.error("Get product transfer history (admin) error:", error);
    res.status(500).json({ success: false, message: "Lỗi server khi lấy lịch sử chuyển cây (admin)" });
  }
};

const createProductCodeForProduct = async (product, cell) => {
  try {
    if (!product) {
      console.error("Product is null or undefined in createProductCodeForProduct");
      return `00.GP.00.F0`;
    }

    const bed = product.bed_id ? await Beds.findByPk(product.bed_id) : null;
    const garden = product.garden_id ? await Garden.findByPk(product.garden_id) : null;
    
    let bedOrder = 0;
    if (bed && garden) {
      bedOrder = await Beds.count({
        where: { 
          garden_id: garden.id,
          created_at: { [Op.lte]: bed.created_at || new Date() }
        }
      });
    }
    const BB = String(bedOrder || 1).padStart(2, '0');

    const gardenName = garden ? (garden.name || '') : '';
    function removeVietnameseTones(str) {
      if (!str) return '';
      return str.normalize('NFD').replace(/\p{Diacritic}/gu, '').replace(/đ/g, 'd').replace(/Đ/g, 'D');
    }
    const gardenNameNoTones = removeVietnameseTones(gardenName);
    const words = gardenNameNoTones.split(/\s+/).filter(Boolean);
    const gardenNameAbbr = words.map(w => w[0]).join('').toUpperCase();
    const CCCC = gardenNameAbbr || 'GP';

    let birthYear = new Date().getFullYear();
    if (product.birth_date) {
      const parsedDate = new Date(product.birth_date);
      if (!isNaN(parsedDate.getTime())) {
        birthYear = parsedDate.getFullYear();
      }
    }
    const DD = String(birthYear).slice(-2);

    const cellNumber = cell ? (cell.number || 1) : 1;
    const columns = bed ? (parseInt(bed.column) || 1) : 1;
    
    const rowNumber = Math.ceil(cellNumber / columns);
    
    const colIndex = ((cellNumber - 1) % columns) + 1;
    const columnLetter = String.fromCharCode(64 + (colIndex > 0 && colIndex <= 26 ? colIndex : 1));
    
    const AA = `${rowNumber}${columnLetter}`;

    const productCode = `${DD}.${CCCC}.${BB}.${AA}`;
    
    return productCode;
  } catch (error) {
    console.error("Create product code helper error:", error);
    const birthYear = new Date().getFullYear();
    const DD = String(birthYear).slice(-2);
    const productId = product ? (product.id || '0') : '0';
    return `${DD}.GP.00.F${productId}`;
  }
};

export const assignProductToCell = async (req, res) => {
  try {
    let { product_ids, cell_ids } = req.body;
    const { product_id } = req.body;

    if (!Array.isArray(product_ids) && product_id && Array.isArray(cell_ids)) {
      if (cell_ids.length !== 1) {
        return res.status(400).json({
          success: false,
          message: "Payload cũ chỉ hỗ trợ gán 1 ô. Vui lòng truyền product_ids tương ứng với cell_ids"
        });
      }
      product_ids = [product_id];
    }

    if (!Array.isArray(product_ids) || !Array.isArray(cell_ids) || product_ids.length === 0 || cell_ids.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Vui lòng truyền product_ids và cell_ids là mảng, không được rỗng"
      });
    }
    if (product_ids.length !== cell_ids.length) {
      return res.status(400).json({
        success: false,
        message: "Số lượng product_ids và cell_ids phải bằng nhau"
      });
    }
    const results = [];
    for (let i = 0; i < product_ids.length; i++) {
      const currentProductId = Number(product_ids[i]);
      const currentCellId = Number(cell_ids[i]);
      if (!Number.isInteger(currentProductId) || !Number.isInteger(currentCellId)) {
        results.push({ success: false, message: "product_id hoặc cell_id không hợp lệ", product_id: product_ids[i], cell_id: cell_ids[i] });
        continue;
      }

      const product = await Product.findByPk(currentProductId);
      if (!product) {
        results.push({ success: false, message: `Không tìm thấy sản phẩm id ${currentProductId}`, product_id: currentProductId, cell_id: currentCellId });
        continue;
      }
      const elevatedRoles = ["admin", "provider", "staff", "manager"];
      const canManageAny = elevatedRoles.includes(req.user?.role);
      if (!canManageAny && Number(product.user_id) !== Number(req.user?.id)) {
        results.push({ success: false, message: `Bạn không có quyền gán ô cho cây id ${currentProductId}`, product_id: currentProductId, cell_id: currentCellId });
        continue;
      }
      const garden_id = product.garden_id;
      const bed_id = product.bed_id;
      if (!garden_id || !bed_id) {
        results.push({ success: false, message: `Sản phẩm ${currentProductId} chưa có garden_id hoặc bed_id`, product_id: currentProductId, cell_id: currentCellId });
        continue;
      }
      const cell = await Cell.findOne({ where: { id: currentCellId, bed_id: bed_id } });
      if (!cell) {
        results.push({ success: false, message: `Ô ${currentCellId} không tồn tại hoặc không thuộc luống ${bed_id}`, product_id: currentProductId, cell_id: currentCellId });
        continue;
      }
      const bed = await Beds.findOne({ where: { id: bed_id, garden_id: garden_id } });
      if (!bed) {
        results.push({ success: false, message: `Luống ${bed_id} không thuộc vườn ${garden_id}`, product_id: currentProductId, cell_id: currentCellId });
        continue;
      }
      if (bed.age && product.age && bed.age !== product.age) {
        results.push({ 
          success: false, 
          message: `Sản phẩm tuổi ${product.age} không phù hợp với luống tuổi ${bed.age}`, 
          product_id: currentProductId,
          cell_id: currentCellId,
          product_age: product.age,
          bed_age: bed.age
        });
        continue;
      }
      try {
        await sequelize.transaction(async (t) => {
          await Cell.findOne({ where: { id: currentCellId }, lock: t.LOCK.UPDATE, transaction: t });
          const existingProduct = await Product.findOne({
            where: { cell_id: currentCellId, is_active: true },
            transaction: t,
          });
          if (existingProduct && Number(existingProduct.id) !== Number(product.id)) {
            const err = new Error('CELL_TAKEN');
            err.code = 'CELL_TAKEN';
            throw err;
          }
          await product.update({ garden_id: garden_id, bed_id: bed_id, cell_id: currentCellId }, { transaction: t });
        });
      } catch (e) {
        if (e.code === 'CELL_TAKEN') {
          results.push({ success: false, message: `Ô ${currentCellId} đã có sản phẩm khác`, product_id: currentProductId, cell_id: currentCellId });
          continue;
        }
        throw e;
      }
      await product.reload();
      const productCode = await createProductCodeForProduct(product, cell);
      await product.update({ code: productCode });
      results.push({ 
        success: true, 
        product_id: product.id, 
        cell_id: currentCellId,
        product_code: productCode 
      });
    }

    res.json({
      success: true,
      message: "Gán ô trồng cho nhiều cây thành công",
      data: results
    });
  } catch (error) {
    console.error("Assign product to cell error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi gán ô trồng"
    });
  }
};

export const getAvailableCells = async (req, res) => {
  try {
    const { garden_id, bed_id } = req.query;
    const parsedGardenId = parseOptionalNumber(garden_id, 'Vườn', { integer: true, min: 1 });
    if (!parsedGardenId.valid) return invalidNumberResponse(res, parsedGardenId);

    const parsedBedId = parseOptionalNumber(bed_id, 'Luống', { integer: true, min: 1 });
    if (!parsedBedId.valid) return invalidNumberResponse(res, parsedBedId);

    let whereClause = {};
    if (parsedGardenId.value !== undefined) {
      const beds = await Beds.findAll({ where: { garden_id: parsedGardenId.value } });
      const bedIds = beds.map(b => b.id);
      whereClause.bed_id = { [Op.in]: bedIds };
    }
    if (parsedBedId.value !== undefined) {
      whereClause.bed_id = parsedBedId.value;
    }

    const cells = await Cell.findAll({
      where: whereClause,
      include: [
        {
          model: Beds,
          include: [{ model: Garden }]
        }
      ]
    });

    const cellIdsInScope = cells.map(c => c.id);

    const usedCells = await Product.findAll({
      where: {
        cell_id: { [Op.in]: cellIdsInScope.length > 0 ? cellIdsInScope : [0] },
        is_active: true
      },
      attributes: ['cell_id'],
      group: ['cell_id'],
      raw: true
    });
    const usedCellIds = usedCells.map(p => p.cell_id);

    const cellsWithStatus = cells.map(cell => ({
      ...cell.toJSON(),
      occupied: usedCellIds.includes(cell.id)
    }));

    res.json({
      success: true,
      data: {
        cells: cellsWithStatus,
        total_cells: cells.length,
        used_cells: usedCellIds.length,
        available_count: cells.length - usedCellIds.length
      }
    });

  } catch (error) {
    console.error("Get available cells error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi lấy danh sách ô trồng"
    });
  }
};

export const getCellUsageStats = async (req, res) => {
  try {
    const totalCells = await Cell.count();
    
    const usedCells = await Product.count({
      where: { 
        cell_id: { [Op.not]: null }, 
        is_active: true 
      }
    });

    const emptyCells = totalCells - usedCells;

    const gardenStats = await Garden.findAll({
      attributes: ['id', 'name'],
      include: [{
        model: Beds,
        attributes: ['id', 'name'],
        include: [{
          model: Cell,
          attributes: ['id']
        }]
      }]
    });

    const gardenUsage = await Promise.all(gardenStats.map(async (garden) => {
      const totalCellsInGarden = garden.Beds.reduce((sum, bed) => sum + bed.Cells.length, 0);
      
      const usedCellsInGarden = await Product.count({
        where: { 
          garden_id: garden.id,
          cell_id: { [Op.not]: null }, 
          is_active: true 
        }
      });

      return {
        garden_id: garden.id,
        garden_name: garden.name,
        total_cells: totalCellsInGarden,
        used_cells: usedCellsInGarden,
        empty_cells: totalCellsInGarden - usedCellsInGarden,
        usage_percentage: totalCellsInGarden > 0 ? ((usedCellsInGarden / totalCellsInGarden) * 100).toFixed(2) : 0
      };
    }));

    const ageStats = await Product.findAll({
      where: { 
        cell_id: { [Op.not]: null }, 
        is_active: true,
        age: { [Op.not]: null }
      },
      attributes: [
        'age',
        [sequelize.fn('COUNT', sequelize.col('id')), 'count']
      ],
      group: ['age'],
      order: [['age', 'ASC']]
    });

    res.json({
      success: true,
      data: {
        overview: {
          total_cells: totalCells,
          used_cells: usedCells,
          empty_cells: emptyCells,
          usage_percentage: totalCells > 0 ? ((usedCells / totalCells) * 100).toFixed(2) : 0
        },
        garden_usage: gardenUsage,
        age_distribution: ageStats.map(stat => ({
          age: stat.age,
          count: stat.getDataValue('count')
        }))
      }
    });

  } catch (error) {
    console.error("Get cell usage stats error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi lấy thống kê sử dụng ô trồng"
    });
  }
};

export const moveProductToNewCell = async (req, res) => {
  try {
    const { product_id, new_garden_id, new_bed_id, new_cell_id } = req.body;

    if (!product_id || !new_garden_id || !new_bed_id || !new_cell_id) {
      return res.status(400).json({
        success: false,
        message: "Vui lòng cung cấp đầy đủ thông tin: product_id, new_garden_id, new_bed_id, new_cell_id"
      });
    }

    const product = await Product.findOne({
      where: { id: product_id, is_active: true }
    });

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy sản phẩm"
      });
    }

    const existingProductAtNewCell = await Product.findOne({
      where: { cell_id: new_cell_id, is_active: true }
    });

    if (existingProductAtNewCell) {
      return res.status(400).json({
        success: false,
        message: "Ô đích đã có sản phẩm khác"
      });
    }

    const newCell = await Cell.findOne({
      where: { id: new_cell_id, bed_id: new_bed_id },
      include: [{
        model: Beds,
        where: { garden_id: new_garden_id }
      }]
    });

    if (!newCell) {
      return res.status(404).json({
        success: false,
        message: "Ô đích không hợp lệ hoặc không thuộc luống/vườn được chỉ định"
      });
    }

    const oldLocation = {
      garden_id: product.garden_id,
      bed_id: product.bed_id,
      cell_id: product.cell_id
    };

    await product.update({
      garden_id: new_garden_id,
      bed_id: new_bed_id,
      cell_id: new_cell_id
    });

    res.json({
      success: true,
      message: "Chuyển sản phẩm sang ô mới thành công",
      data: {
        product_id: product.id,
        old_location: oldLocation,
        new_location: {
          garden_id: new_garden_id,
          bed_id: new_bed_id,
          cell_id: new_cell_id
        }
      }
    });

  } catch (error) {
    console.error("Move product to new cell error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi chuyển sản phẩm"
    });
  }
};

export const getMyProductsWithLocation = async (req, res) => {
  try {
    const { garden_id, bed_id, has_location } = req.query;
    const { page, limit, offset } = parsePagination(req.query, 10);

    let whereClause = { 
      user_id: req.user.id, 
      is_active: true 
    };

    if (garden_id) {
      const gardenId = parsePositiveInt(garden_id);
      if (!gardenId) {
        return res.status(400).json({ success: false, message: "garden_id không hợp lệ" });
      }
      whereClause.garden_id = gardenId;
    }

    if (bed_id) {
      const bedId = parsePositiveInt(bed_id);
      if (!bedId) {
        return res.status(400).json({ success: false, message: "bed_id không hợp lệ" });
      }
      whereClause.bed_id = bedId;
    }

    if (has_location !== undefined) {
      if (has_location === 'true') {
        whereClause.cell_id = { [Op.not]: null };
      } else if (has_location === 'false') {
        whereClause.cell_id = null;
      } else {
        return res.status(400).json({ success: false, message: "has_location không hợp lệ" });
      }
    }

    const { count, rows } = await Product.findAndCountAll({
      where: whereClause,
      include: [
        {
          model: Garden,
          attributes: ['id', 'name']
        },
        {
          model: Beds,
          attributes: ['id', 'name']
        },
        {
          model: Cell,
          attributes: ['id', 'number']
        }
      ],
      limit,
      offset,
      order: [['created_at', 'DESC']]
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
    console.error("Get my products with location error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi lấy danh sách sản phẩm"
    });
  }
};

export const getGardensForProductAge = async (req, res) => {
  try {
    const { age, status, birth_date } = req.query;
    const parsedAge = parseOptionalNumber(age, 'Tuổi', { integer: true, min: 0 });
    if (!parsedAge.valid) return invalidNumberResponse(res, parsedAge);

    const bedWhereClause = {};
    if (parsedAge.value !== undefined) bedWhereClause.age = parsedAge.value;
    if (status) bedWhereClause.status = status;
    if (birth_date) bedWhereClause.birth_date = birth_date;
    bedWhereClause.is_visible = true;

    const gardens = await Garden.findAll({
      attributes: ['id', 'name', 'description'],
      include: [{
        model: Beds,
        attributes: ['id', 'name', 'age', 'status', 'birth_date', 'is_visible'],
        where: Object.keys(bedWhereClause).length > 0 ? bedWhereClause : undefined,
        required: true
      }],
    });

    const conditions = [];
    if (age) conditions.push(`tuổi=${age}`);
    if (status) conditions.push(`trạng thái=${status}`);
    if (birth_date) conditions.push(`ngày sinh=${birth_date}`);
    const conditionText = conditions.length > 0 ? ` với điều kiện: ${conditions.join(', ')}` : '';

    res.json({
      success: true,
      data: gardens,
      message: `Tìm thấy ${gardens.length} vườn có luống phù hợp${conditionText}`
    });

  } catch (error) {
    console.error("Get gardens for product age error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi lấy danh sách vườn"
    });
  }
};

export const getBedsForProductAge = async (req, res) => {
  try {
    const { garden_id, age, status, birth_date } = req.query;
    const parsedGardenId = parseOptionalNumber(garden_id, 'Vườn', { integer: true, min: 1 });
    if (!parsedGardenId.valid) return invalidNumberResponse(res, parsedGardenId);

    const parsedAge = parseOptionalNumber(age, 'Tuổi', { integer: true, min: 0 });
    if (!parsedAge.valid) return invalidNumberResponse(res, parsedAge);

    const whereClause = {};
    if (parsedGardenId.value !== undefined) whereClause.garden_id = parsedGardenId.value;
    if (parsedAge.value !== undefined) whereClause.age = parsedAge.value;
    if (status) whereClause.status = status;
    if (birth_date) whereClause.birth_date = birth_date;
    whereClause.is_visible = true;

    const beds = await Beds.findAll({
      where: whereClause,
      attributes: ['id', 'name', 'age', 'status', 'birth_date', 'column', 'is_visible'],
      include: [
        {
          model: Garden,  
          attributes: ['id', 'name']
        }
      ]
    });

    const bedIds = beds.map(b => b.id);
    let cellCounts = {};
    let usedCellCounts = {};
    if (bedIds.length > 0) {
      const cells = await Cell.findAll({
        where: { bed_id: bedIds },
        attributes: ['bed_id'],
      });
      cells.forEach(cell => {
        cellCounts[cell.bed_id] = (cellCounts[cell.bed_id] || 0) + 1;
      });
      const usedCells = await Product.findAll({
        where: {
          cell_id: { [Op.not]: null },
          is_active: true,
          bed_id: { [Op.in]: bedIds }
        },
        attributes: ['bed_id'],
        raw: true
      });
      usedCells.forEach(p => {
        usedCellCounts[p.bed_id] = (usedCellCounts[p.bed_id] || 0) + 1;
      });
    }

    const bedsWithCellCount = beds.map(bed => {
      const bedJson = bed.toJSON();
      const cell_count = cellCounts[bed.id] || 0;
      const used_count = usedCellCounts[bed.id] || 0;
      return {
        ...bedJson,
        cell_count,
        available_cells: cell_count - used_count
      };
    });

    const conditions = [];
    if (age) conditions.push(`tuổi=${age}`);
    if (status) conditions.push(`trạng thái=${status}`);
    if (birth_date) conditions.push(`ngày sinh=${birth_date}`);
    const conditionText = conditions.length > 0 ? ` với điều kiện: ${conditions.join(', ')}` : '';
    const locationText = garden_id ? ` trong vườn ${garden_id}` : '';

    res.json({
      success: true,
      data: bedsWithCellCount,
      message: `Tìm thấy ${beds.length} luống phù hợp${conditionText}${locationText}`
    });

  } catch (error) {
    console.error("Get beds for product age error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi lấy danh sách luống"
    });
  }
};

export const getBedStatuses = async (req, res) => {
  try {
    const statuses = await Beds.findAll({
      attributes: [
        [sequelize.fn('DISTINCT', sequelize.col('status')), 'status']
      ],
      where: {
        status: { [Op.not]: null }
      },
      order: [['status', 'ASC']],
      raw: true
    });

    const statusList = statuses.map(item => item.status).filter(status => status !== null);

    res.json({
      success: true,
      data: statusList,
      message: `Tìm thấy ${statusList.length} trạng thái duy nhất`
    });

  } catch (error) {
    console.error("Get bed statuses error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi lấy danh sách trạng thái"
    });
  }
};

export const getBedBirthDates = async (req, res) => {
  try {
    const birthDates = await Beds.findAll({
      attributes: [
        [sequelize.fn('DISTINCT', sequelize.col('birth_date')), 'birth_date']
      ],
      where: {
        birth_date: { [Op.not]: null }
      },
      order: [['birth_date', 'ASC']],
      raw: true
    });

    const birthDateList = birthDates.map(item => item.birth_date).filter(date => date !== null);

    res.json({
      success: true,
      data: birthDateList,
      message: `Tìm thấy ${birthDateList.length} ngày sinh duy nhất`
    });

  } catch (error) {
    console.error("Get bed birth dates error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi lấy danh sách ngày sinh"
    });
  }
};
export const getAdminProductsUnSold = async (req, res) => {
  try {
    const adminUsers = await User.findAll({ where: { role: { [Op.in]: ['admin', 'provider'] } }, attributes: ['id'] });
    const adminUserIds = adminUsers.map(u => u.id);
    const { search, type, category_id, slug, garden_id, approval_status, include_children } = req.query;
    const { page, limit, offset } = parsePagination(req.query, 10);
    const parsedGardenId = parseOptionalNumber(garden_id, 'Vườn', { integer: true, min: 1 });
    if (!parsedGardenId.valid) return invalidNumberResponse(res, parsedGardenId);

    const parsedCategoryId = parseOptionalNumber(category_id, 'Danh mục', { integer: true, min: 1 });
    if (!parsedCategoryId.valid) return invalidNumberResponse(res, parsedCategoryId);

    const whereClause = {
      user_id: { [Op.in]: adminUserIds },
      is_active: true,
      stock: { [Op.gt]: 0 }
    };
    applyTemplateProductFilter(whereClause, parseBooleanInput(include_children));
    if (parsedGardenId.value !== undefined) whereClause.garden_id = parsedGardenId.value;
    if (slug) whereClause.slug = { [Op.like]: `%${slug}%` };
    if (parsedCategoryId.value !== undefined) whereClause.category_id = parsedCategoryId.value;
    if (type) whereClause.type = type;
    applyApprovalFilter(whereClause, approval_status);
    if (search) {
      whereClause[Op.or] = [
        { name: { [Op.like]: `%${search}%` } },
        { description: { [Op.like]: `%${search}%` } },
      ];
    }
    const { count, rows } = await Product.findAndCountAll({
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
    console.error("Get admin unsold products error:", error);
    res.status(500).json({ success: false, message: "Lỗi server khi lấy sản phẩm admin chưa bán" });
  }
};

export const getSoldProducts = async (req, res) => {
  try {
    const adminUsers = await User.findAll({ where: { role: { [Op.in]: ['admin', 'provider'] } }, attributes: ['id'] });
    const adminUserIds = adminUsers.map(u => u.id);
    const { search, type, category_id, slug, garden_id, approval_status } = req.query;
    const { page, limit, offset } = parsePagination(req.query, 10);
    const parsedGardenId = parseOptionalNumber(garden_id, 'Vườn', { integer: true, min: 1 });
    if (!parsedGardenId.valid) return invalidNumberResponse(res, parsedGardenId);

    const parsedCategoryId = parseOptionalNumber(category_id, 'Danh mục', { integer: true, min: 1 });
    if (!parsedCategoryId.valid) return invalidNumberResponse(res, parsedCategoryId);

    const whereClause = {
      user_id: { [Op.notIn]: adminUserIds },
      is_active: true,
      stock: { [Op.gt]: 0 }
    };
    if (parsedGardenId.value !== undefined) whereClause.garden_id = parsedGardenId.value;
    if (slug) whereClause.slug = { [Op.like]: `%${slug}%` };
    if (parsedCategoryId.value !== undefined) whereClause.category_id = parsedCategoryId.value;
    if (type) whereClause.type = type;
    applyApprovalFilter(whereClause, approval_status);
    if (search) {
      whereClause[Op.or] = [
        { name: { [Op.like]: `%${search}%` } },
        { description: { [Op.like]: `%${search}%` } },
      ];
    }
    const { count, rows } = await Product.findAndCountAll({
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
    console.error("Get sold products error:", error);
    res.status(500).json({ success: false, message: "Lỗi server khi lấy sản phẩm đã bán" });
  }
};

export const getProductCountByAge = async (req, res) => {
  try {
    const { age } = req.query;

    if (!age) {
      return res.status(400).json({ 
        success: false, 
        message: "Thiếu tham số age" 
      });
    }

    const ageArray = parsePositiveIntList(age);
    if (!ageArray) {
      return res.status(400).json({ 
        success: false, 
        message: "Giá trị age không hợp lệ" 
      });
    }

    const providerAdminUsers = await User.findAll({
    where: { role: { [Op.in]: ['provider', 'admin'] } },
    attributes: ['id']
  });
    const providerAdminUserIds = providerAdminUsers.map(u => u.id);

    const count = await Product.count({
      where: {
        age: { [Op.in]: ageArray },
        is_active: true,
        parent_product_id: null,
        user_id: { [Op.in]: providerAdminUserIds }
      }
    });

    res.json({
      success: true,
      data: {
        age_values: ageArray,
        total_count: count
      }
    });

  } catch (error) {
    console.error("Get product count by age error:", error);
    res.status(500).json({ 
      success: false, 
      message: "Lỗi server khi đếm sản phẩm theo tuổi" 
    });
  }
};
export const getProductAges = async (req, res) => {
  try {
    const providerAdminUsers = await User.findAll({
      where: { role: { [Op.in]: ['provider', 'admin'] } },
      attributes: ['id'],
    });
    const providerAdminUserIds = providerAdminUsers.map(u => u.id);

    const whereClause = {
      age: { [Op.not]: null },
      is_active: true,
      approval_status: 'approved',
      stock: { [Op.gt]: 0 },
      user_id: { [Op.in]: providerAdminUserIds },
    };
    await addVisibleBedConstraint(whereClause);
    applyTemplateProductFilter(whereClause);

    const ageStats = await Product.findAll({
      where: whereClause,
      attributes: [
        [sequelize.cast(sequelize.col('age'), 'INTEGER'), 'age'],
        [sequelize.fn('COUNT', sequelize.col('id')), 'product_count'],
        [sequelize.fn('SUM', sequelize.col('stock')), 'total_stock'],
      ],
      group: ['age'],
      order: [[sequelize.cast(sequelize.col('age'), 'INTEGER'), 'ASC']]
    });
    const result = ageStats.map(item => ({
      age: parseInt(item.getDataValue('age')),
      product_count: parseInt(item.getDataValue('product_count')) || 0,
      total_stock: parseInt(item.getDataValue('total_stock')) || 0,
    }));
    res.json({
      success: true,
      data: result,
      message: `Tìm thấy ${result.length} nhóm tuổi sản phẩm`
    });
  } catch (error) {
    console.error("Get product ages error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi lấy danh sách tuổi sản phẩm"
    });
  }
}


export const getAgeListOfMyPlant = async (req, res) => {
  try {
    const ageStats = await Product.findAll({
      where: {
        age: { [Op.not]: null },
        user_id: req.user.id,
        is_active: true,
        stock: { [Op.gt]: 0 },
      },
      attributes: [
        [sequelize.cast(sequelize.col('age'), 'INTEGER'), 'age'],
        [sequelize.fn('SUM', sequelize.col('stock')), 'total_stock']
      ],
      group: ['age'],
      order: [[sequelize.cast(sequelize.col('age'), 'INTEGER'), 'ASC']]
    });
    const result = ageStats.map(item => ({
      age: parseInt(item.age),
      total_stock: parseInt(item.getDataValue('total_stock'))
    }));

    const filteredResult = result.filter(item => item.total_stock > 0);

    res.json({
      success: true,
      data: filteredResult,
      message: `Tìm thấy ${filteredResult.length} tuổi sản phẩm duy nhất của bạn`
    });
  }
  catch (error) {
    console.error("Get age list of my plant error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi lấy danh sách tuổi sản phẩm của bạn"
    });
  }
}
