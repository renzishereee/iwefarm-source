import { nowVn, vnPlusMs } from '../helpers/vnTime.js'
import {
  Order,
  User,
  OrderItem,
  Setting,
  Wallet,
  Transaction,
  ShippingFee,
  Beds,
  Garden,
  MasterWalletLog,
  CommissionLog,
  Cart,
} from "../models/index.js";
import { CartItem } from "../models/CartItem.js";
import { alertNewOrder } from '../services/TelegramOrderAlert.js';
import { Product } from "../models/Product.js";
import { PaymentMethod } from "../models/PaymentMethod.js";
import { Op, or } from "sequelize";
import { sequelize } from "../config/database.js";
import { ProcessedGinsengProduct } from "../models/ProcessedGinsengProduct.js";
import { CampaignReward } from "../models/CampaignReward.js";
import PDFDocument from "pdfkit";
import fs from "fs";
import BonusTreePromoService from "../services/BonusTreePromoService.js";
import { CommissionService } from "../services/CommissionService.js";
import { RankService } from "../services/RankService.js";
import { NotificationService } from "../services/NotificationService.js";
import EmailService from "../services/EmailService.js";
import { sendAndPersistToUser } from "../helpers/notificationHelper.js";
import { notifyAdminsAndProvidersOrderPaidSafely } from "../helpers/orderPaidAdminNotifier.js";
import { UserSales } from "../models/UserSales.js";
import {
  canPayWithPoints,
  isPointPaymentCode,
  POINT_PAYMENT_TREE_BLOCKED_MESSAGE,
} from "../helpers/paymentMethodCodes.js";
import { ProductService } from "../models/ProductService.js";
import ProductServiceManager from "../services/ProductServiceManager.js";
import {
  calculateProductTotalPrice,
  calculateOrderItemWithVAT,
  getCalculatedFeeOption,
  getGroupedFeeOptionsForProduct,
  getVatPlantPercent,
  getVatServicePercent,
  getVatProcessedPercent,
  getDynamicPrice,
} from "../services/ProductFeeCalculator.js";
import { FirstVerifiedFreeTreeCampaignService } from "../services/FirstVerifiedFreeTreeCampaignService.js";
import {
  finalizeOrderProductReservations,
  PRODUCT_INVENTORY_STATUS,
  releaseOrderProductReservations,
  reserveTreeProducts,
} from "../services/ProductInventoryService.js";

export const reverseFulfilledOrder = async (orderId, { actorId = null, reason = "" } = {}) => {
  const t = await sequelize.transaction();
  try {
    const order = await Order.findByPk(orderId, { lock: t.LOCK.UPDATE, transaction: t });
    if (!order) {
      await t.rollback();
      return { ok: false, message: "Không tìm thấy đơn hàng" };
    }

    if (order.status === "cancelled" || order.status === "refunded") {
      await t.rollback();
      return { ok: true, alreadyReversed: true, message: "Đơn đã được huỷ/đảo ngược trước đó" };
    }

    const total = Number(order.total_amount) || 0;
    const masterWallet = await CommissionService.getMasterWallet(t);

    const commissionLogs = await CommissionLog.findAll({
      where: { order_id: order.id, status: "paid" },
      transaction: t,
    });
    const clawedBackLogIds = [];
    let totalClawback = 0;
    for (const log of commissionLogs) {
      const amount = Number(log.amount) || 0;
      if (amount <= 0) continue;
      const recipWallet = await Wallet.findOne({
        where: { user_id: log.to_user_id, type: "user" },
        lock: t.LOCK.UPDATE,
        transaction: t,
      });
      if (recipWallet) {
        await recipWallet.decrement("balance", { by: amount, transaction: t });
        await recipWallet.reload({ transaction: t });
        await Transaction.create({
          wallet_id: recipWallet.id,
          user_id: log.to_user_id,
          type: "commission",
          fluctuation_type: "decrease",
          amount,
          balance_after: recipWallet.balance,
          status: "completed",
          note: `Thu hồi hoa hồng do huỷ đơn #${order.id}`,
          created_at: new Date(),
          updated_at: new Date(),
        }, { transaction: t });
        totalClawback += amount;
        clawedBackLogIds.push(log.id);
      } else {
        console.error(
          `⚠️ [Clawback] Không tìm thấy ví người nhận #${log.to_user_id} (commission log #${log.id}, ${amount}đ, đơn #${order.id}) — KHÔNG thu hồi được, cần xử lý tay`
        );
      }
    }
    if (totalClawback > 0) {
      const before = Number(masterWallet.balance);
      await masterWallet.increment("balance", { by: totalClawback, transaction: t });
      await masterWallet.reload({ transaction: t });
      await MasterWalletLog.create({
        wallet_id: masterWallet.id,
        transaction_type: "adjustment",
        amount: totalClawback,
        balance_before: before,
        balance_after: masterWallet.balance,
        related_order_id: order.id,
        related_commission_log_ids: clawedBackLogIds,
        notes: `Thu hồi hoa hồng do huỷ đơn #${order.id}`,
      }, { transaction: t });
    }

    const pm = order.payment_method_id ? await PaymentMethod.findByPk(order.payment_method_id, { transaction: t }) : null;
    const pmCode = (pm?.code || order.payment_method || "").toLowerCase();
    let refundedToWallet = 0;
    let manualRefundRequired = false;
    if (pmCode === "point" && total > 0) {
      let userWallet = await Wallet.findOne({
        where: { user_id: order.user_id, type: "user" },
        lock: t.LOCK.UPDATE,
        transaction: t,
      });
      if (!userWallet) {
        userWallet = await Wallet.create({ user_id: order.user_id, type: "user", balance: 0 }, { transaction: t });
      }
      const mwBefore = Number(masterWallet.balance);
      await masterWallet.decrement("balance", { by: total, transaction: t });
      await masterWallet.reload({ transaction: t });
      await userWallet.increment("balance", { by: total, transaction: t });
      await userWallet.reload({ transaction: t });
      await Transaction.create({
        wallet_id: userWallet.id,
        user_id: order.user_id,
        type: "refund",
        fluctuation_type: "increase",
        amount: total,
        balance_after: userWallet.balance,
        status: "completed",
        note: `Hoàn điểm do huỷ đơn #${order.id}`,
        created_at: new Date(),
        updated_at: new Date(),
      }, { transaction: t });
      await MasterWalletLog.create({
        wallet_id: masterWallet.id,
        transaction_type: "refund",
        amount: total,
        balance_before: mwBefore,
        balance_after: masterWallet.balance,
        related_user_id: order.user_id,
        related_order_id: order.id,
        notes: `Hoàn điểm cho user do huỷ đơn #${order.id}`,
      }, { transaction: t });
      refundedToWallet = total;
    } else if (total > 0) {
      manualRefundRequired = true;
    }

    const userSale = await UserSales.findOne({
      where: { user_id: order.user_id, type: "purchase" },
      lock: t.LOCK.UPDATE,
      transaction: t,
    });
    if (userSale) {
      const newAmount = Math.max(0, Number(userSale.amount) - total);
      await userSale.update({ amount: newAmount }, { transaction: t });
    }

    const orderItems = await OrderItem.findAll({ where: { order_id: order.id }, transaction: t });
    for (const item of orderItems) {
      if (item.processed_ginseng_product_id) {
        const pgp = await ProcessedGinsengProduct.findByPk(item.processed_ginseng_product_id, {
          lock: t.LOCK.UPDATE,
          transaction: t,
        });
        if (pgp) await pgp.increment("stock", { by: item.quantity, transaction: t });
      }
    }

    const services = await ProductService.findAll({ where: { order_id: order.id }, transaction: t });
    for (const svc of services) {
      if (svc.status !== "cancelled") {
        await svc.update({ status: "cancelled", notes: `Huỷ do huỷ đơn #${order.id}` }, { transaction: t });
      }
      const createdProduct = await Product.findByPk(svc.product_id, { lock: t.LOCK.UPDATE, transaction: t });
      if (createdProduct && Number(createdProduct.user_id) === Number(order.user_id)) {
        await createdProduct.update({ is_active: false }, { transaction: t });
      }
    }

    order.status = "cancelled";
    if (manualRefundRequired) {
      const curNote = order.note || "";
      if (!curNote.includes("CẦN HOÀN TIỀN THỦ CÔNG")) {
        order.note = `${curNote} [CẦN HOÀN TIỀN THỦ CÔNG #${order.id}]`.trim();
      }
    }
    await order.save({ transaction: t });

    await t.commit();

    try { await releaseOrderProductReservations(order.id); } catch (e) { console.error("releaseOrderProductReservations:", e.message); }
    try { await FirstVerifiedFreeTreeCampaignService.cancelOrderReservation(order.id); } catch (e) { console.error("cancelOrderReservation:", e.message); }

    console.log(`✅ Reversed order #${order.id}: clawback=${totalClawback}, refundWallet=${refundedToWallet}, manualRefund=${manualRefundRequired}`);
    return { ok: true, refundedToWallet, manualRefundRequired, commissionClawback: totalClawback };
  } catch (err) {
    await t.rollback();
    console.error("reverseFulfilledOrder error:", err);
    throw err;
  }
};

const TREE_CONTRACT_VERSION = "ginseng-purchase-care-v1-2026-06-02";
const TREE_CONTRACT_DOCUMENT_URL =
  process.env.TREE_CONTRACT_DOCUMENT_URL ||
  "https://iwefarm.com.vn/contracts/hop-dong-mua-ban-ky-gui-cham-soc-sam-ngoc-linh.html";
const PROCESSED_GINSENG_DELIVERY_STATUSES = [
  "preparing",
  "shipping",
  "delivered",
  "cancelled",
];
const DEFAULT_PROCESSED_GINSENG_DELIVERY_STATUS = "preparing";

const parseOptionalJsonField = (value, fieldName) => {
  if (value === undefined || value === null || value === '') return null;
  if (typeof value === 'object') return value;
  if (typeof value !== 'string') return value;

  try {
    return JSON.parse(value);
  } catch {
    const error = new Error(`${fieldName} không đúng định dạng JSON`);
    error.statusCode = 400;
    throw error;
  }
};

const parseNonNegativeNumber = (value) => {
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? number : null;
};

const parsePositiveInt = (value) => {
  const number = Number(value);
  return Number.isInteger(number) && number > 0 ? number : null;
};

const parsePagination = (query, defaultLimit = 10) => {
  const page = parsePositiveInt(query.page) || 1;
  const limit = Math.min(parsePositiveInt(query.limit) || defaultLimit, 100);
  return { page, limit, offset: (page - 1) * limit };
};

const parseDateRange = (query) => {
  const range = {};
  if (query.start_date) {
    const start = new Date(`${query.start_date}T00:00:00.000Z`);
    if (!Number.isNaN(start.getTime())) range[Op.gte] = start;
  }
  if (query.end_date) {
    const end = new Date(`${query.end_date}T23:59:59.999Z`);
    if (!Number.isNaN(end.getTime())) range[Op.lte] = end;
  }
  return Object.keys(range).length ? range : null;
};

const applyOrderFilters = (query) => {
  const { search, status, type, order_no } = query;
  const whereClause = {};

  if (search) {
    whereClause.order_no = { [Op.like]: `%${search}%` };
  }

  if (status) {
    whereClause.status = status;
  }

  if (order_no) {
    whereClause.order_no = { [Op.eq]: order_no };
  }

  if (type) {
    whereClause.type = type;
  }

  const createdAtRange = parseDateRange(query);
  if (createdAtRange) {
    whereClause.created_at = createdAtRange;
  }

  return whereClause;
};

const validateSelectedFeeOptions = async (product, careFeeOptionId, insuranceFeeOptionId) => {
  if (product?.birth_date) return { success: true };

  if (careFeeOptionId) {
    const careOption = await getCalculatedFeeOption(product, careFeeOptionId, "care");
    if (!careOption) return { success: false, message: "Phí chăm sóc không hợp lệ cho cây này" };
  }
  if (insuranceFeeOptionId) {
    const insuranceOption = await getCalculatedFeeOption(product, insuranceFeeOptionId, "insurance");
    if (!insuranceOption) return { success: false, message: "Phí bảo hiểm không hợp lệ cho cây này" };
  }
  return { success: true };
};

const calculateProductOrderLine = async ({
  userId,
  product,
  quantity = 1,
  careFeeOptionId = null,
  insuranceFeeOptionId = null,
  transaction = null,
  allowCampaign = true,
}) => {
  const dynamic = product?.birth_date ? await getDynamicPrice(product.birth_date) : null;
  if (dynamic) {
    const { basePrice, careFee, guaranteeFee, monthAge } = dynamic;
    const qty = Math.max(1, Number(quantity) || 1);
    const unitPrice = basePrice + careFee + guaranteeFee;
    const lineTotal = unitPrice * qty;
    const vatCalc = await calculateOrderItemWithVAT(product, quantity);

    if (allowCampaign) {
      const campaignResult = await FirstVerifiedFreeTreeCampaignService.calculateLineDynamic({
        userId,
        product,
        quantity,
        basePrice,
        careFee,
        guaranteeFee,
        transaction,
      });
      if (campaignResult.eligible && Number(campaignResult.discount_amount) > 0) {
        const grossPlantSubtotal = basePrice * qty;
        const productDiscount = Math.min(Number(campaignResult.discount_amount) || 0, grossPlantSubtotal);
        const taxablePlantSubtotal = Math.max(0, grossPlantSubtotal - productDiscount);
        const adjustedPlantVat = Math.round(
          taxablePlantSubtotal * ((Number(vatCalc.vatPlantPercent) || 0) / 100)
        );
        const adjustedVatAmount = adjustedPlantVat + Number(vatCalc.careVat || 0) + Number(vatCalc.insuranceVat || 0);
        return {
          ...campaignResult,
          vat_amount: adjustedVatAmount,
          plant_vat: adjustedPlantVat,
          care_vat: vatCalc.careVat,
          insurance_vat: vatCalc.insuranceVat,
        };
      }
    }

    return {
      base_price: basePrice,
      care_fee: careFee,
      insurance_fee: guaranteeFee,
      unit_price: unitPrice,
      line_total: lineTotal,
      discount_amount: 0,
      eligible: false,
      reason: 'dynamic_pricing',
      metadata: { pricing_type: 'dynamic', month_age: monthAge },
      vat_amount: vatCalc.vatAmount,
      plant_vat: vatCalc.plantVat,
      care_vat: vatCalc.careVat,
      insurance_vat: vatCalc.insuranceVat,
    };
  }

  const careFeeOption = careFeeOptionId
    ? await getCalculatedFeeOption(product, careFeeOptionId, "care")
    : null;
  const insuranceFeeOption = insuranceFeeOptionId
    ? await getCalculatedFeeOption(product, insuranceFeeOptionId, "insurance")
    : null;

  if (allowCampaign) {
    const campaignResult = await FirstVerifiedFreeTreeCampaignService.calculateLine({
      userId,
      product,
      quantity,
      careFeeOption,
      insuranceFeeOption,
      transaction,
    });
    const vatCalc = await calculateOrderItemWithVAT(product, quantity, careFeeOptionId, insuranceFeeOptionId);
    const productSubtotal = (Number(product?.price) || 0) * Math.max(1, Number(quantity) || 1);
    const productDiscount = Math.min(Number(campaignResult.discount_amount) || 0, productSubtotal);
    const taxableProductSubtotal = Math.max(0, productSubtotal - productDiscount);
    const adjustedPlantVat = Math.round(
      taxableProductSubtotal * ((Number(vatCalc.vatPlantPercent) || 0) / 100)
    );
    const adjustedVatAmount = adjustedPlantVat + Number(vatCalc.careVat || 0) + Number(vatCalc.insuranceVat || 0);
    return {
      ...campaignResult,
      vat_amount: adjustedVatAmount,
      plant_vat: adjustedPlantVat,
      care_vat: vatCalc.careVat,
      insurance_vat: vatCalc.insuranceVat,
    };
  }

  const total = await calculateProductTotalPrice(product, quantity, careFeeOptionId, insuranceFeeOptionId);
  const vatCalc = await calculateOrderItemWithVAT(product, quantity, careFeeOptionId, insuranceFeeOptionId);
  return {
    base_price: Number(product?.price) || 0,
    care_fee: Number(careFeeOption?.price) || 0,
    insurance_fee: Number(insuranceFeeOption?.price) || 0,
    unit_price: await calculateProductTotalPrice(product, 1, careFeeOptionId, insuranceFeeOptionId),
    line_total: total,
    discount_amount: 0,
    metadata: null,
    vat_amount: vatCalc.vatAmount,
    plant_vat: vatCalc.plantVat,
    care_vat: vatCalc.careVat,
    insurance_vat: vatCalc.insuranceVat,
  };
};

const getTermsAcceptancePayload = (termsAccepted) =>
  termsAccepted === true
    ? {
        terms_accepted_at: nowVn(),
        terms_version: TREE_CONTRACT_VERSION,
        terms_document_url: TREE_CONTRACT_DOCUMENT_URL,
      }
    : {};

const rejectMissingTreeContract = (res) =>
  res.status(400).json({
    success: false,
    message:
      "Vui lòng đọc và đồng ý Hợp đồng mua bán, ký gửi và chăm sóc cây Sâm Ngọc Linh trước khi thanh toán",
  });

const formatCurrency = (amount) =>
  new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
  }).format(Number(amount) || 0);

const ORDER_STATUS_LABELS = {
  pending: 'Chờ xử lý',
  paid: 'Đã thanh toán',
  processing: 'Đang xử lý',
  completed: 'Hoàn thành',
  cancelled: 'Đã hủy',
  refunded: 'Đã hoàn tiền',
};

const buildOrderNotificationPayload = async (order, user) => {
  const orderUser = user || await User.findByPk(order.user_id, {
    attributes: ["id", "full_name", "email", "phone"],
  });
  const items = await OrderItem.findAll({
    where: { order_id: order.id },
    include: [
      {
        model: Product,
        attributes: [
          "id",
          "code",
          "name",
          "name_en",
          "slug",
          "price",
          "camera_url",
          "camera_username",
          "camera_password",
        ],
      },
      { model: ProcessedGinsengProduct, attributes: ["id", "name", "name_en", "slug", "price"] },
    ],
  });

  const orderItems = items.map((item) => {
    const product = item.Product || item.ProcessedGinsengProduct;
    const productName = product?.name || product?.code || `Sản phẩm #${item.product_id || item.processed_ginseng_product_id || item.id}`;
    const productNameEn = (product?.name_en && String(product.name_en).trim()) ? String(product.name_en).trim() : productName;
    return {
      orderItemId: item.id,
      productId: item.product_id || item.processed_ginseng_product_id,
      productType: item.processed_ginseng_product_id ? "processed_ginseng_product" : "product",
      productName,
      productNameEn,
      productCode: product?.code,
      quantity: item.quantity,
      unitPrice: formatCurrency(item.unit_price),
      totalPrice: formatCurrency(item.total_price),
      careFeeOptionId: item.care_fee_option_id,
      insuranceFeeOptionId: item.insurance_fee_option_id,
      cameraUrl: item.Product?.camera_url,
      cameraUsername: item.Product?.camera_username,
      cameraPassword: item.Product?.camera_password,
    };
  });

  const summaryAgg = new Map();
  for (const it of items) {
    const p = it.Product || it.ProcessedGinsengProduct;
    const nm = p?.name || p?.code || `Sản phẩm #${it.product_id || it.processed_ginseng_product_id || it.id}`;
    const nmEn = (p?.name_en && String(p.name_en).trim()) ? String(p.name_en).trim() : nm;
    const cur = summaryAgg.get(nm) || { qty: 0, total: 0, nameEn: nmEn };
    cur.qty += Number(it.quantity) || 0;
    cur.total += Number(it.total_price) || 0;
    summaryAgg.set(nm, cur);
  }
  const itemSummary = [...summaryAgg.entries()]
    .map(([nm, v]) => `${nm} x${v.qty} (${formatCurrency(v.total)})`)
    .join("; ");
  const itemSummaryEn = [...summaryAgg.entries()]
    .map(([, v]) => `${v.nameEn} x${v.qty} (${formatCurrency(v.total)})`)
    .join("; ");

  return {
    orderNo: order.order_no,
    totalAmount: formatCurrency(order.total_amount),
    orderId: order.id,
    statusText: ORDER_STATUS_LABELS[order.status] || order.status,
    customerId: orderUser?.id || order.user_id,
    customerName: order.customer_name || orderUser?.full_name,
    customerPhone: order.customer_phone || orderUser?.phone,
    customerEmail: order.customer_email || orderUser?.email,
    shippingAddress: order.shipping_address,
    createdAt: order.created_at,
    subtotalValue: Number(order.subtotal) || 0,
    vatAmountValue: Number(order.vat_amount) || 0,
    shippingFeeValue: Number(order.shipping_fee) || 0,
    totalAmountValue: Number(order.total_amount) || 0,
    contractUrl: order.terms_document_url,
    contractVersion: order.terms_version,
    itemSummary,
    itemSummaryEn,
    orderItems,
  };
};

const generateUniqueSlug = async (baseName, baseSlug, count) => {
  const existingProducts = await Product.findAll({
    where: {
      slug: { [Op.like]: `${baseSlug}-%` },
    },
    attributes: ["slug"],
  });
  let maxIndex = 0;
  const regex = new RegExp(`^${baseSlug}-(\\d+)$`);
  existingProducts.forEach((p) => {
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

const sendOrderCreatedNotification = async (order, user) => {
  try {
    const payload = await buildOrderNotificationPayload(order, user);
    const notificationTemplate = NotificationService.createNotificationTemplate(
      "ORDER_CREATED",
      payload
    );

    if (notificationTemplate) {
      await sendAndPersistToUser(user.id, notificationTemplate);
    }
  } catch (error) {
    console.error("Send order created notification error:", error);
  }
};

const sendOrderStatusNotification = async (order, user, newStatus) => {
  try {
    let notificationTemplate = null;
    const payload = await buildOrderNotificationPayload(order, user);

    switch (newStatus) {
      case "paid":
        notificationTemplate = NotificationService.createNotificationTemplate(
          "ORDER_PAID",
          payload
        );
        break;
      case "cancelled":
        notificationTemplate = NotificationService.createNotificationTemplate(
          "ORDER_CANCELLED",
          {
            ...payload,
            reason: order.cancel_reason || "",
          }
        );
        break;
    }

    if (notificationTemplate) {
      await sendAndPersistToUser(user.id, notificationTemplate);
    }

    if (newStatus === "paid" && payload.customerEmail) {
      EmailService.sendPaymentSuccessEmail(
        payload.customerEmail,
        payload.customerName,
        payload
      ).catch((emailError) => {
        console.error("Failed to send payment success email:", emailError);
      });
    }
  } catch (error) {
    console.error("Send order status notification error:", error);
  }
};

const sendOrderQRPaymentNotificationForAdmin = async (order, adminUsers) => {
  try {
    const payload = await buildOrderNotificationPayload(order, null);
    const notificationTemplate = NotificationService.createNotificationTemplate(
      "QR_PAYMENT_ORDER",
      payload
    );
    if (notificationTemplate) {
      await Promise.all(
        adminUsers.map((adminUser) =>
          sendAndPersistToUser(adminUser.id, notificationTemplate)
        )
      );
    }
  } catch (error) {
    console.error("Send QR payment order notification error:", error);
  }
};

const notifyOrderCreatedSafely = async (order, user) => {
  try {
    await sendOrderCreatedNotification(order, user);
  } catch (error) {
    console.error("Failed to send order created notification:", error);
  }
  alertNewOrder(order, user).catch((e) => console.error("[telegram] alert error:", e.message));
};

const notifyProvidersAboutOrderSafely = async (order) => {
  try {
    const items = await OrderItem.findAll({
      where: { order_id: order.id },
      attributes: ["product_id", "source_product_id", "processed_ginseng_product_id"],
    });
    if (!items.length) return;

    const ownerIds = new Set();

    const treeProductIds = [
      ...new Set(items.map((i) => i.source_product_id || i.product_id).filter(Boolean)),
    ];
    if (treeProductIds.length) {
      const products = await Product.findAll({
        where: { id: { [Op.in]: treeProductIds } },
        attributes: ["id", "user_id"],
      });
      products.forEach((p) => p.user_id && ownerIds.add(Number(p.user_id)));
    }

    const processedIds = [
      ...new Set(items.map((i) => i.processed_ginseng_product_id).filter(Boolean)),
    ];
    if (processedIds.length) {
      const pgs = await ProcessedGinsengProduct.findAll({
        where: { id: { [Op.in]: processedIds } },
        attributes: ["id", "user_id"],
      });
      pgs.forEach((p) => p.user_id && ownerIds.add(Number(p.user_id)));
    }

    if (ownerIds.size === 0) return;

    const providers = await User.findAll({
      where: { id: { [Op.in]: [...ownerIds] }, role: "provider" },
      attributes: ["id"],
    });
    if (!providers.length) return;

    const payload = await buildOrderNotificationPayload(order, null);
    const tpl = NotificationService.createNotificationTemplate("QR_PAYMENT_ORDER", payload);
    if (tpl) {
      await Promise.all(providers.map((p) => sendAndPersistToUser(p.id, tpl)));
    }
  } catch (error) {
    console.error("Failed to notify providers about new order:", error);
  }
};

const notifyAdminsAboutQRPaymentOrderSafely = async (order) => {
  try {
    const adminUsers = await User.findAll({
      where: { role: { [Op.in]: ["admin", "staff"] } },
    });

    if (adminUsers.length > 0) {
      await sendOrderQRPaymentNotificationForAdmin(order, adminUsers);
    }

    await notifyProvidersAboutOrderSafely(order);
  } catch (error) {
    console.error("Failed to send new order notification to admin:", error);
  }
};

const _cancelExpiredPendingOrdersForUser = async (userId) => {
  if (!userId) return;
  const pad2 = (v) => String(v).padStart(2, "0");
  const vnMidnight = new Date(new Date().toLocaleString("en-US", { timeZone: "Asia/Ho_Chi_Minh" }));
  vnMidnight.setHours(0, 0, 0, 0);
  const threshold = `${vnMidnight.getFullYear()}-${pad2(vnMidnight.getMonth() + 1)}-${pad2(vnMidnight.getDate())} 00:00:00`;
  const [due] = await sequelize.query(
    `SELECT id FROM orders WHERE status = 'pending' AND user_id = :userId AND created_at < :threshold`,
    { replacements: { userId, threshold } }
  );
  if (!due.length) return;
  const orders = await Order.findAll({ where: { id: due.map((o) => o.id) } });
  for (const order of orders) {
    try {
      await releaseOrderProductReservations(order.id);
      await FirstVerifiedFreeTreeCampaignService.cancelOrderReservation(order.id);
      await order.update({ status: "cancelled" });
      console.log(`[lazy-cancel] Đơn #${order.id} đã hủy do quá hạn thanh toán (qua ngày).`);
    } catch (e) {
      console.error(`[lazy-cancel] Bỏ qua đơn #${order.id} do lỗi, thử lại lần sau:`, e?.message || e);
    }
  }
};

export const getOrders = async (req, res) => {
  try {
    const { search, status, type } = req.query;
    const { page, limit, offset } = parsePagination(req.query);

    const whereClause = {};

    if (search) {
      whereClause.order_no = { [Op.like]: `%${search}%` };
    }

    if (status) {
      whereClause.status = status;
    }

    whereClause.user_id = req.user.id;

    try { await _cancelExpiredPendingOrdersForUser(req.user.id); } catch (e) { console.error("[getOrders] lazy-cancel:", e?.message || e); }

    if (type) {
      whereClause.type = type;
    }

    const { count, rows } = await Order.findAndCountAll({
      where: whereClause,
      include: [
        {
          model: OrderItem,
          attributes: [
            "id",
            "product_id",
            "source_product_id",
            "processed_ginseng_product_id",
            "quantity",
            "unit_price",
            "total_price",
          ],
          include: [
            {
              model: Product,
              include: [
                {
                  model: Beds,
                },
                {
                  model: Garden,
                }
              ],

            },
            {
              model: ProcessedGinsengProduct,
              attributes: ["id", "name", "name_en", "price", "images"],
            },
          ],
        },
      ],
      limit,
      offset,
      order: [["created_at", "DESC"]],
    });

    res.json({
      success: true,
      data: {
        orders: rows,
        pagination: {
          currentPage: page,
          totalPages: count === 0 ? 0 : Math.ceil(count / limit),
          totalItems: count,
          itemsPerPage: limit,
        },
      },
    });
  } catch (error) {
    console.error("Get orders error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi lấy danh sách đơn hàng",
    });
  }
};

export const getOrdersByAdmin = async (req, res) => {
  try {
    const { page, limit, offset } = parsePagination(req.query);
    const whereClause = applyOrderFilters(req.query);

    const { count, rows } = await Order.findAndCountAll({
      where: whereClause,
      include: [
        {
          model: User,
          attributes: ["id", "full_name", "email", "phone"],
        },
        {
          model: OrderItem,
          attributes: [
            "id",
            "product_id",
            "source_product_id",
            "processed_ginseng_product_id",
            "quantity",
            "unit_price",
            "total_price",
          ],
          include: [
            {
              model: Product,
              attributes: [
                "id",
                "name",
                "price",
                "images",
                "type",
                "age",
                "status",
                "birth_date",
              ],
            },
            {
              model: ProcessedGinsengProduct,
              attributes: ["id", "name", "name_en", "price", "images"],
            },
          ],
        },
      ],
      limit,
      offset,
      order: [["created_at", "DESC"]],
    });

    const ordersWithPaymentMethod = await Promise.all(
      rows.map(async (order) => {
        let payment_method = null;
        if (order.payment_method_id) {
          payment_method = await PaymentMethod.findByPk(order.payment_method_id, {
            attributes: ["id", "name", "name_en", "code", "image_url"],
          });
        }
        return {
          ...order.toJSON(),
          payment_method,
        };
      })
    );

    res.json({
      success: true,
      data: {
        orders: ordersWithPaymentMethod,
        pagination: {
          currentPage: page,
          totalPages: count === 0 ? 0 : Math.ceil(count / limit),
          totalItems: count,
          itemsPerPage: limit,
        },
      },
    });
  } catch (error) {
    console.error("Get orders error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi lấy danh sách đơn hàng",
    });
  }
};

const ORDER_EXPORT_LIMIT = 1000;

const ORDER_TYPE_LABELS = {
  product: "Sản phẩm tại vườn",
  processed_ginseng: "Sâm chế biến",
};

const ORDER_EXPORT_DELIVERY_STATUS_LABELS = {
  preparing: "Đang chuẩn bị",
  shipping: "Đang giao",
  delivered: "Đã giao",
  cancelled: "Đã hủy giao",
};

const formatVnd = (value) => {
  const amount = Number(value || 0);
  return `${new Intl.NumberFormat("vi-VN").format(amount)} đ`;
};

const formatOrderDate = (value) => {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return new Intl.DateTimeFormat("vi-VN", {
    timeZone: "UTC",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(date);
};

const getPdfFontPath = () => {
  const candidates = [
    "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
    "/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf",
    "/System/Library/Fonts/Supplemental/Arial Unicode.ttf",
    "/System/Library/Fonts/Supplemental/Arial.ttf",
  ];
  return candidates.find((candidate) => fs.existsSync(candidate)) || null;
};

const getOrderProductName = (item) => {
  if (item.Product) {
    return `${item.Product.name || "Sản phẩm"}${item.Product.id ? `\nID: ${item.Product.id}` : ""}`;
  }
  if (item.ProcessedGinsengProduct) {
    return `${item.ProcessedGinsengProduct.name || "Sâm chế biến"}${item.ProcessedGinsengProduct.id ? `\nID: ${item.ProcessedGinsengProduct.id}` : ""}`;
  }
  return item.product_id || item.processed_ginseng_product_id
    ? `ID: ${item.product_id || item.processed_ginseng_product_id}`
    : "-";
};

const buildInvoiceRows = (orders) => {
  return orders.flatMap((order) => {
    const grouped = new Map();
    for (const item of (order.OrderItems || [])) {
      const key = item.source_product_id || item.product_id || item.processed_ginseng_product_id || item.id;
      if (!grouped.has(key)) {
        grouped.set(key, { ref: item, quantity: 0, lineTotal: 0 });
      }
      const g = grouped.get(key);
      g.quantity += Number(item.quantity || 0);
      const itemSubtotal = Number(item.total_price || (Number(item.unit_price || 0) * Number(item.quantity || 1)));
      g.lineTotal += itemSubtotal + Number(item.vat_amount || 0);
    }
    const groups = grouped.size ? [...grouped.values()] : [null];
    return groups.map((g) => ({
      orderNo: order.order_no || String(order.id),
      paymentMethod: order.payment_method?.name || "-",
      status: ORDER_STATUS_LABELS[order.status] || order.status || "-",
      deliveryStatus: order.delivery_status ? ORDER_EXPORT_DELIVERY_STATUS_LABELS[order.delivery_status] || order.delivery_status : "-",
      createdAt: formatOrderDate(order.created_at),
      type: ORDER_TYPE_LABELS[order.type] || order.type || "-",
      product: g ? getOrderProductName(g.ref) : "-",
      quantity: g ? g.quantity : "-",
      unitPrice: g ? formatVnd(g.quantity > 0 ? Math.round(g.lineTotal / g.quantity) : g.lineTotal) : "-",
      lineTotal: g ? formatVnd(g.lineTotal) : "-",
      totalAmount: formatVnd(order.total_amount),
      shippingFee: formatVnd(order.shipping_fee),
      customerName: order.customer_name || order.User?.full_name || "-",
      customerEmail: order.customer_email || order.User?.email || "-",
      customerPhone: order.customer_phone || order.User?.phone || "-",
      shippingAddress: order.shipping_address || "-",
    }));
  });
};

const drawTableRow = (doc, columns, row, x, y, options = {}) => {
  const padding = 3;
  const fontSize = options.header ? 6.2 : 5.8;
  doc.fontSize(fontSize);
  if (options.header) doc.fillColor("#111827");
  const cellHeights = columns.map((column) => {
    const value = String(row[column.key] ?? "");
    return doc.heightOfString(value, {
      width: column.width - padding * 2,
      align: column.align || "left",
    }) + padding * 2;
  });
  const height = Math.max(options.header ? 22 : 18, ...cellHeights);

  let cursorX = x;
  columns.forEach((column) => {
    doc
      .rect(cursorX, y, column.width, height)
      .fillAndStroke(options.header ? "#F3F4F6" : "#FFFFFF", "#D1D5DB");
    doc
      .fillColor("#111827")
      .text(String(row[column.key] ?? ""), cursorX + padding, y + padding, {
        width: column.width - padding * 2,
        align: column.align || "left",
      });
    cursorX += column.width;
  });

  return height;
};

export const exportInvoicesByAdmin = async (req, res) => {
  try {
    const whereClause = applyOrderFilters(req.query);
    const orders = await Order.findAll({
      where: whereClause,
      include: [
        {
          model: User,
          attributes: ["id", "full_name", "email", "phone"],
        },
        {
          model: OrderItem,
          attributes: ["id", "product_id", "source_product_id", "processed_ginseng_product_id", "quantity", "unit_price", "total_price", "vat_amount"],
          include: [
            {
              model: Product,
              attributes: ["id", "name", "price", "images", "type", "age"],
            },
            {
              model: ProcessedGinsengProduct,
              attributes: ["id", "name", "name_en", "price", "images"],
            },
          ],
        },
      ],
      order: [["created_at", "DESC"]],
      limit: ORDER_EXPORT_LIMIT,
    });

    const ordersWithPaymentMethod = await Promise.all(
      orders.map(async (order) => {
        let payment_method = null;
        if (order.payment_method_id) {
          payment_method = await PaymentMethod.findByPk(order.payment_method_id, {
            attributes: ["id", "name", "name_en", "code", "image_url"],
          });
        }
        return {
          ...order.toJSON(),
          payment_method,
        };
      })
    );

    const rows = buildInvoiceRows(ordersWithPaymentMethod);
    const doc = new PDFDocument({ size: "A3", layout: "landscape", margin: 18, bufferPages: true });
    const fontPath = getPdfFontPath();
    if (fontPath) doc.font(fontPath);

    const fileName = `hoa-don-don-hang-${new Date().toISOString().slice(0, 10)}.pdf`;
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="${fileName}"`);
    doc.pipe(res);

    const columns = [
      { key: "orderNo", label: "Mã đơn hàng", width: 78 },
      { key: "paymentMethod", label: "PTTT", width: 52 },
      { key: "status", label: "Thanh toán", width: 58 },
      { key: "deliveryStatus", label: "Trạng thái giao hàng", width: 58 },
      { key: "createdAt", label: "Ngày đặt", width: 72 },
      { key: "type", label: "Loại sản phẩm", width: 58 },
      { key: "product", label: "Tên sản phẩm", width: 118 },
      { key: "quantity", label: "SL", width: 24, align: "center" },
      { key: "unitPrice", label: "Đơn giá (gồm VAT)", width: 52, align: "right" },
      { key: "lineTotal", label: "Thành tiền (gồm VAT)", width: 54, align: "right" },
      { key: "totalAmount", label: "Tổng tiền", width: 54, align: "right" },
      { key: "shippingFee", label: "Phí vận chuyển", width: 48, align: "right" },
      { key: "customerName", label: "Tên khách hàng", width: 72 },
      { key: "customerEmail", label: "Email khách hàng", width: 92 },
      { key: "customerPhone", label: "SĐT khách hàng", width: 64 },
      { key: "shippingAddress", label: "Địa chỉ giao hàng", width: 140 },
    ];
    const tableWidth = columns.reduce((sum, column) => sum + column.width, 0);
    const startX = doc.page.margins.left;
    let y = doc.page.margins.top;

    doc.fontSize(13).fillColor("#111827").text("Báo cáo hóa đơn đơn hàng", startX, y);
    doc.fontSize(7).fillColor("#4B5563").text(`Số dòng: ${rows.length} | Xuất lúc: ${formatOrderDate(new Date())}`, startX, y + 18);
    if (req.query.start_date || req.query.end_date) {
      doc.text(`Khoảng ngày: ${req.query.start_date || "..."} - ${req.query.end_date || "..."}`, startX, y + 29);
      y += 44;
    } else {
      y += 36;
    }

    const header = Object.fromEntries(columns.map((column) => [column.key, column.label]));
    const drawHeader = () => {
      y += drawTableRow(doc, columns, header, startX, y, { header: true });
    };
    drawHeader();

    rows.forEach((row) => {
      doc.fontSize(5.8);
      const rowHeight = Math.max(
        18,
        ...columns.map((column) =>
          doc.heightOfString(String(row[column.key] ?? ""), {
            width: column.width - 6,
            align: column.align || "left",
          }) + 6
        )
      );

      if (y + rowHeight > doc.page.height - doc.page.margins.bottom) {
        doc.addPage();
        y = doc.page.margins.top;
        drawHeader();
      }
      y += drawTableRow(doc, columns, row, startX, y);
    });

    doc.fontSize(6).fillColor("#6B7280").text(`Tối đa ${ORDER_EXPORT_LIMIT} đơn hàng mỗi lần xuất.`, startX, doc.page.height - 16, {
      width: tableWidth,
      align: "right",
    });
    doc.end();
  } catch (error) {
    console.error("Export invoices error:", error);
    if (!res.headersSent) {
      res.status(500).json({
        success: false,
        message: "Lỗi server khi xuất hóa đơn",
      });
    }
  }
};

export const cancelOrder = async (req, res) => {
  let transaction = null;
  try {
    const orderId = parsePositiveInt(req.params.id);
    if (!orderId) {
      return res.status(400).json({
        success: false,
        message: "ID đơn hàng không hợp lệ",
      });
    }

    transaction = await sequelize.transaction();

    const order = await Order.findByPk(orderId, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!order) {
      await transaction.rollback();
      transaction = null;
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy đơn hàng",
      });
    }

    const elevatedRoles = ["admin", "provider", "staff", "manager"];
    const canManageOrders = elevatedRoles.includes(req.user?.role);
    if (!canManageOrders && Number(order.user_id) !== Number(req.user?.id)) {
      await transaction.rollback();
      transaction = null;
      return res.status(403).json({
        success: false,
        message: "Bạn không có quyền hủy đơn hàng này",
      });
    }

    if (order.status === "cancelled") {
      await transaction.rollback();
      transaction = null;
      return res.status(400).json({
        success: false,
        message: "Đơn hàng đã bị hủy trước đó!",
      });
    }

    if (order.status !== "pending") {
      await transaction.rollback();
      transaction = null;
      return res.status(400).json({
        success: false,
        message: "Chỉ có thể hủy đơn hàng đang chờ thanh toán",
      });
    }

    await releaseOrderProductReservations(order.id, transaction);
    order.status = "cancelled";
    await order.save({ transaction });
    await FirstVerifiedFreeTreeCampaignService.cancelOrderReservation(order.id, { transaction });
    await transaction.commit();
    transaction = null;

    res.json({
      success: true,
      message: "Đã hủy đơn hàng thành công",
      data: order,
    });

    sendOrderStatusNotification(order, req.user, "cancelled").catch((err) => {
      console.error("Failed to send order cancelled notification:", err);
    });
  } catch (error) {
    if (transaction && !transaction.finished) await transaction.rollback();
    console.error("Cancel order error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi hủy đơn hàng",
    });
  }
};

export const getOrderById = async (req, res) => {
  try {
    const orderId = parsePositiveInt(req.params.id);
    if (!orderId) {
      return res.status(400).json({
        success: false,
        message: "ID đơn hàng không hợp lệ",
      });
    }

    const order = await Order.findByPk(orderId, {
      include: [
        {
          model: User,
          attributes: ["id", "full_name", "email", "phone"],
        },
        {
          model: OrderItem,
          attributes: [
            "id",
            "product_id",
            "source_product_id",
            "processed_ginseng_product_id",
            "quantity",
            "unit_price",
            "total_price",
            "care_fee",
            "insurance_fee",
            "vat_amount",
            "plant_vat",
            "care_vat",
            "insurance_vat",
          ],
          include: [
            {
              model: Product,
              include: [
                {
                  model: Beds,
                },
                {
                  model: Garden,
                }
              ],
            
            },
            {
              model: ProcessedGinsengProduct,
              attributes: ["id", "name", "name_en", "price", "images"],
            },
          ],
        },
      ],
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy đơn hàng",
      });
    }

    const elevatedRoles = ["admin", "provider", "staff", "manager"];
    const canManageOrders = elevatedRoles.includes(req.user?.role);
    if (!canManageOrders && Number(order.user_id) !== Number(req.user?.id)) {
      return res.status(403).json({
        success: false,
        message: "Bạn không có quyền xem đơn hàng này",
      });
    }

    let payment_method = null;
    if (order.payment_method_id) {
      payment_method = await PaymentMethod.findByPk(order.payment_method_id, {
        attributes: ["id", "name", "name_en", "code", "image_url"],
      });
    }

    res.json({
      success: true,
      data: {
        ...order.toJSON(),
        payment_method,
      },
    });
  } catch (error) {
    console.error("Get order by ID error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi lấy thông tin đơn hàng",
    });
  }
};

export const createOrderFromCartItems = async (req, res) => {
  let transaction = null;
  try {
    const { ProcessedGinsengProduct } = await import(
      "../models/ProcessedGinsengProduct.js"
    );
    const { cart_item_ids } = req.body;
    if (!Array.isArray(cart_item_ids) || cart_item_ids.length === 0) {
      return res
        .status(400)
        .json({ success: false, message: "Thiếu danh sách cart_item_ids" });
    }
    const shippingAddress = String(req.body.shipping_address || "").trim();
    if (!shippingAddress) {
      return res
        .status(400)
        .json({ success: false, message: "Vui lòng nhập địa chỉ giao hàng" });
    }
    transaction = await sequelize.transaction();

    const cart = await Cart.findOne({
      where: { user_id: req.user.id, status: "active" },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!cart) {
      await transaction.rollback();
      transaction = null;
      return res.status(400).json({
        success: false,
        message: "Không tìm thấy giỏ hàng đang hoạt động",
      });
    }

    const cartItems = await CartItem.findAll({
      where: { id: cart_item_ids, cart_id: cart.id },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    const cartItemOrder = new Map(cart_item_ids.map((id, index) => [Number(id), index]));
    cartItems.sort((a, b) => (cartItemOrder.get(a.id) ?? 0) - (cartItemOrder.get(b.id) ?? 0));
    if (!cartItems.length) {
      await transaction.rollback();
      transaction = null;
      return res
        .status(400)
        .json({
          success: false,
          message: "Không tìm thấy sản phẩm trong giỏ hàng",
        });
    }
    const includesTreeProduct = cartItems.some(
      (item) => item.item_type === "product"
    );
    if (includesTreeProduct && req.body.terms_accepted !== true) {
      await transaction.rollback();
      transaction = null;
      return rejectMissingTreeContract(res);
    }
    for (const item of cartItems) {
      if (item.item_type === "product") {
        const product = await Product.findByPk(item.item_id, {
          transaction,
          lock: transaction.LOCK.UPDATE,
        });
        if (!product) {
          await transaction.rollback();
          transaction = null;
          return res
            .status(400)
            .json({ success: false, message: "Không tìm thấy sản phẩm trong giỏ hàng" });
        }
        if (item.quantity > product.stock) {
          await transaction.rollback();
          transaction = null;
          return res
            .status(400)
            .json({ success: false, message: `Sản phẩm ${product.name} vượt quá tồn kho` });
        }
      } else if (item.item_type === "processed_ginseng_product") {
        const product = await ProcessedGinsengProduct.findByPk(item.item_id, {
          transaction,
          lock: transaction.LOCK.UPDATE,
        });
        if (!product) {
          await transaction.rollback();
          transaction = null;
          return res
            .status(400)
            .json({
              success: false,
              message: "Không tìm thấy sản phẩm trong giỏ hàng",
            });
        }
        if (item.quantity > product.stock) {
          await transaction.rollback();
          transaction = null;
          return res
            .status(400)
            .json({
              success: false,
              message: `Sản phẩm ${product.name} vượt quá tồn kho`,
            });
        }
      }
    }
    let subtotal = 0;
    let totalVat = 0;
    let campaignRewardDraft = null;
    const productLinePrices = new Map();
    for (const item of cartItems) {
      let product = null;
      if (item.item_type === "product") {
        product = await Product.findByPk(item.item_id, { transaction });

        const careFeeOptionId = item.care_fee_option_id;
        const insuranceFeeOptionId = item.insurance_fee_option_id;
        const feeValidation = await validateSelectedFeeOptions(product, careFeeOptionId, insuranceFeeOptionId);
        if (!feeValidation.success) {
          await transaction.rollback();
          transaction = null;
          return res.status(400).json({ success: false, message: feeValidation.message });
        }
        const productLine = await calculateProductOrderLine({
          userId: req.user.id,
          product,
          quantity: item.quantity,
          careFeeOptionId,
          insuranceFeeOptionId,
          transaction,
          allowCampaign: !campaignRewardDraft,
        });
        productLinePrices.set(item.id, productLine);
        if (!campaignRewardDraft && productLine.discount_amount > 0) {
          campaignRewardDraft = {
            product_id: item.item_id,
            discount_amount: productLine.discount_amount,
            metadata: productLine.metadata,
          };
        }
        subtotal += productLine.line_total;
        totalVat += productLine.vat_amount || 0;
      } else if (item.item_type === "processed_ginseng_product") {
        product = await ProcessedGinsengProduct.findByPk(item.item_id, { transaction });
        const processedPrice = item.quantity * (product?.price || 0);
        const vatProcessedPercent = await getVatProcessedPercent();
        const processedVat = Math.round(processedPrice * (vatProcessedPercent / 100));
        subtotal += processedPrice;
        totalVat += processedVat;
      }
    }
    let shippingFeeValue = 0;
    let shippingFeeId = req.body.shipping_fee_id ?? req.body.shipping_fee;

    if (shippingFeeId) {
      const feeObj = await ShippingFee.findByPk(shippingFeeId, { transaction });
      if (feeObj) {
        shippingFeeValue = Number(feeObj.price) || 0;
      }
    }
    const total_amount = Number(subtotal) + Number(totalVat) + Number(shippingFeeValue);
    let orderType = "product";
    if (cartItems.length > 0) {
      const firstItemType = cartItems[0].item_type;
      orderType =
        firstItemType === "processed_ginseng_product"
          ? "processed_ginseng"
          : "product";
    }

    if (req.body.payment_method_id) {
      const pmSel = await PaymentMethod.findByPk(req.body.payment_method_id, { transaction });
      if (pmSel && pmSel.active === false) {
        await transaction.rollback();
        transaction = null;
        return res.status(400).json({
          success: false,
          message: "Phương thức thanh toán này hiện không còn được áp dụng. Vui lòng chọn phương thức khác.",
        });
      }
      if (
        isPointPaymentCode(pmSel?.code) &&
        !canPayWithPoints({ items: cartItems, isPromo: Boolean(campaignRewardDraft) })
      ) {
        await transaction.rollback();
        transaction = null;
        return res.status(400).json({
          success: false,
          message: POINT_PAYMENT_TREE_BLOCKED_MESSAGE,
        });
      }
    }

    const orderNo = `ORD${Date.now()}${Math.floor(Math.random() * 1000)}`;
    const order = await Order.create(
      {
        user_id: req.user.id,
        type: orderType,
        status: "pending",
        total_amount,
        subtotal,
        vat_amount: totalVat,
        shipping_address: shippingAddress,
        payment_method_id: req.body.payment_method_id || null,
        shipping_fee: shippingFeeValue,
        shipping_fee_id: shippingFeeId || null,
        delivery_status: null,
        customer_name: req.body.customer_name || "",
        customer_phone: req.body.customer_phone || "",
        customer_email: req.body.customer_email || "",
        note: req.body.note || "",
        order_no: orderNo,
        ...getTermsAcceptancePayload(req.body.terms_accepted),
      },
      { transaction }
    );
    if (campaignRewardDraft) {
      await FirstVerifiedFreeTreeCampaignService.reserveReward({
        userId: req.user.id,
        orderId: order.id,
        productId: campaignRewardDraft.product_id,
        discountAmount: campaignRewardDraft.discount_amount,
        metadata: campaignRewardDraft.metadata,
        transaction,
      });
    }
    for (const item of cartItems) {
      let product = null;
      let itemPrice = 0;
      let itemLine = null;

      if (item.item_type === "product") {
        product = await Product.findByPk(item.item_id, { transaction });
        itemLine = productLinePrices.get(item.id) || await calculateProductOrderLine({
          userId: req.user.id,
          product,
          quantity: item.quantity,
          careFeeOptionId: item.care_fee_option_id,
          insuranceFeeOptionId: item.insurance_fee_option_id,
          transaction,
          allowCampaign: false,
        });
        itemPrice = itemLine.unit_price;
      } else if (item.item_type === "processed_ginseng_product") {
        product = await ProcessedGinsengProduct.findByPk(item.item_id, { transaction });
        itemPrice = product?.price || 0;
      }

      if (item.item_type === "product") {
        const reservation = await reserveTreeProducts({
          sourceProductId: item.item_id,
          quantity: item.quantity,
          orderId: order.id,
          transaction,
        });

        if (!reservation.success) {
          await transaction.rollback();
          transaction = null;
          return res.status(400).json({ success: false, message: reservation.message });
        }

        if (reservation.legacy) {
          await OrderItem.create(
            {
              order_id: order.id,
              product_id: item.item_id,
              source_product_id: item.item_id,
              quantity: item.quantity,
              unit_price: itemPrice,
              total_price: itemLine?.line_total ?? itemPrice * item.quantity,
              care_fee: itemLine?.care_fee || 0,
              insurance_fee: itemLine?.insurance_fee || 0,
              vat_amount: itemLine?.vat_amount || 0,
              plant_vat: itemLine?.plant_vat || 0,
              care_vat: itemLine?.care_vat || 0,
              insurance_vat: itemLine?.insurance_vat || 0,
              care_fee_option_id: item.care_fee_option_id,
              insurance_fee_option_id: item.insurance_fee_option_id,
            },
            { transaction }
          );
        } else {
          let discountRemaining = Number(itemLine?.discount_amount || 0);
          for (const reservedProduct of reservation.reservedProducts) {
            const unitDiscount = Math.min(discountRemaining, itemPrice);
            const totalPrice = itemPrice - unitDiscount;
            discountRemaining -= unitDiscount;
            await OrderItem.create(
              {
                order_id: order.id,
                product_id: reservedProduct.id,
                source_product_id: item.item_id,
                quantity: 1,
                unit_price: itemPrice,
                total_price: totalPrice,
                care_fee: itemLine?.care_fee || 0,
                insurance_fee: itemLine?.insurance_fee || 0,
                vat_amount: Math.round((itemLine?.vat_amount || 0) / item.quantity),
                plant_vat: Math.round((itemLine?.plant_vat || 0) / item.quantity),
                care_vat: Math.round((itemLine?.care_vat || 0) / item.quantity),
                insurance_vat: Math.round((itemLine?.insurance_vat || 0) / item.quantity),
                care_fee_option_id: item.care_fee_option_id,
                insurance_fee_option_id: item.insurance_fee_option_id,
              },
              { transaction }
            );
          }
        }
      } else {
        const vatProcessedPercent = await getVatProcessedPercent();
        const processedVat = Math.round(itemPrice * item.quantity * (vatProcessedPercent / 100));
        await OrderItem.create(
          {
            order_id: order.id,
            product_id: null,
            processed_ginseng_product_id: item.item_id,
            quantity: item.quantity,
            unit_price: itemPrice,
            total_price: itemPrice * item.quantity,
            vat_amount: processedVat,
            plant_vat: processedVat,
            care_vat: 0,
            insurance_vat: 0,
          },
          { transaction }
        );
      }
      await item.destroy({ transaction });
    }
    const orderItems = await OrderItem.findAll({
      where: { order_id: order.id },
      transaction,
    });
    await transaction.commit();
    transaction = null;

    notifyOrderCreatedSafely(order, req.user);
    notifyAdminsAboutQRPaymentOrderSafely(order);
    res
      .status(201)
      .json({
        success: true,
        message: "Tạo đơn hàng thành công",
        data: { order, items: orderItems },
      });
  } catch (error) {
    if (transaction) await transaction.rollback();
    console.error("Create order from selected cart items error:", error);
    if (error?.message === "FIRST_VERIFIED_FREE_TREE_ALREADY_USED") {
      return res.status(409).json({ success: false, message: "Bạn đã nhận cây tặng của chương trình rồi." });
    }
    if (error?.message === "FIRST_VERIFIED_FREE_TREE_NO_AVAILABLE_SLOTS") {
      return res.status(409).json({ success: false, message: "Chương trình tặng cây đã hết suất." });
    }
    res
      .status(500)
      .json({ success: false, message: "Lỗi server khi tạo đơn hàng" });
  }
};

export const updateOrder = async (req, res) => {
  try {
    const orderId = parsePositiveInt(req.params.id);
    if (!orderId) {
      return res.status(400).json({
        success: false,
        message: "ID đơn hàng không hợp lệ",
      });
    }

    const {
      status,
      delivery_status,
      total_amount,
      shipping_address,
      shipping_fee,
      payment_method,
      meta,
    } = req.body;

    const order = await Order.findByPk(orderId);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy đơn hàng",
      });
    }

    const updateData = {};
    const oldStatus = order.status;
    if (
      status !== undefined
      && ['paid', 'processing', 'completed'].includes(status)
      && !order.paid_at
    ) {
      updateData.paid_at = new Date();
    }
    if (delivery_status !== undefined) {
      const canManageDeliveryStatus =
        order.type === "processed_ginseng" || order.delivery_status !== null;
      if (!canManageDeliveryStatus) {
        return res.status(400).json({
          success: false,
          message: "Trạng thái giao hàng chỉ áp dụng cho đơn có giao hàng",
        });
      }

      if (!PROCESSED_GINSENG_DELIVERY_STATUSES.includes(delivery_status)) {
        return res.status(400).json({
          success: false,
          message: "Trạng thái giao hàng không hợp lệ",
        });
      }

      updateData.delivery_status = delivery_status;
    }
    if (status !== undefined) updateData.status = status;
    if (
      status === "paid" &&
      order.type === "processed_ginseng" &&
      delivery_status === undefined
    ) {
      updateData.delivery_status = DEFAULT_PROCESSED_GINSENG_DELIVERY_STATUS;
    }
    if (total_amount !== undefined) {
      const parsedTotalAmount = parseNonNegativeNumber(total_amount);
      if (parsedTotalAmount === null) {
        return res.status(400).json({
          success: false,
          message: "Tổng tiền đơn hàng không hợp lệ",
        });
      }
      updateData.total_amount = parsedTotalAmount;
    }
    if (shipping_address !== undefined)
      updateData.shipping_address = shipping_address;
    if (shipping_fee !== undefined) {
      const parsedShippingFee = parseNonNegativeNumber(shipping_fee);
      if (parsedShippingFee === null) {
        return res.status(400).json({
          success: false,
          message: "Phí vận chuyển không hợp lệ",
        });
      }
      updateData.shipping_fee = parsedShippingFee;
    }
    if (payment_method !== undefined)
      updateData.payment_method = payment_method;
    if (meta !== undefined) updateData.meta = parseOptionalJsonField(meta, 'meta');

    if (status === "cancelled" && (oldStatus === "paid" || oldStatus === "completed")) {
      try {
        const result = await reverseFulfilledOrder(order.id, {
          actorId: req.user?.id,
          reason: req.body?.cancel_reason || null,
        });
        return res.json({
          success: true,
          message: result.alreadyReversed
            ? "Đơn đã được huỷ/đảo ngược trước đó"
            : result.manualRefundRequired
            ? "Đã huỷ đơn, thu hồi hoa hồng & phục hồi kho. LƯU Ý: cần HOÀN TIỀN THỦ CÔNG cho khách (đơn thanh toán bank/QR)."
            : "Đã huỷ đơn, hoàn điểm vào ví khách & thu hồi hoa hồng.",
          data: result,
        });
      } catch (revErr) {
        console.error("Reverse paid order error:", revErr);
        return res.status(500).json({
          success: false,
          message: "Không thể huỷ đơn đã thanh toán (lỗi khi hoàn tiền/thu hồi hoa hồng). Vui lòng thử lại.",
        });
      }
    }

    if (status === "cancelled" && oldStatus !== "cancelled") {
      await releaseOrderProductReservations(order.id);
      await FirstVerifiedFreeTreeCampaignService.cancelOrderReservation(order.id);
    }

    let didClaimPaidTransition = false;
    if (status === "paid" && oldStatus === "pending") {
      const [claimed] = await Order.update(
        { status: "paid", paid_at: new Date() },
        { where: { id: order.id, status: "pending" } }
      );
      didClaimPaidTransition = claimed === 1;
      if (!didClaimPaidTransition) {
        delete updateData.status;
      }
    }

    await order.update(updateData);

    if (didClaimPaidTransition) {
      const wallet = await Wallet.findOne({
        where: { user_id: order.user_id },
      });
      let userSale = await UserSales.findOne({
        where: { user_id: order.user_id, type: "purchase" },
      });
      if (userSale) {
        await userSale.increment("amount", { by: order.total_amount });
        await userSale.reload();
      } else {
        await UserSales.create({
          user_id: order.user_id,
          amount: order.total_amount,
          type: "purchase",
          note: "Tổng chi tiêu mua hàng",
          product_id: null,
        });
      }
      const orderItems = await OrderItem.findAll({
        where: { order_id: order.id },
      });
      await finalizeOrderProductReservations(order.id, order.user_id);
      for (const item of orderItems) {
        const reservedProduct = item.product_id ? await Product.findByPk(item.product_id) : null;
        if (
          reservedProduct?.parent_product_id &&
          reservedProduct.inventory_status === PRODUCT_INVENTORY_STATUS.SOLD &&
          reservedProduct.user_id === order.user_id
        ) {
          if (item.care_fee_option_id || item.insurance_fee_option_id) {
            try {
              await ProductServiceManager.createService(item, order);
            } catch (serviceError) {
              console.error("Failed to create product services:", serviceError);
            }
          }
          continue;
        }
        if (
          (item.care_fee_option_id || item.insurance_fee_option_id) &&
          item.product_id
        ) {
          const product = await Product.findByPk(item.product_id);
          if (product && product.user_id === order.user_id) {
            const renewalTargets = [];
            if (item.care_fee_option_id || Number(item.care_fee) > 0) {
              renewalTargets.push({
                serviceType: "care",
                feeOptionId: item.care_fee_option_id,
                paidFee: Number(item.care_fee) || 0,
              });
            }
            if (item.insurance_fee_option_id || Number(item.insurance_fee) > 0) {
              renewalTargets.push({
                serviceType: "insurance",
                feeOptionId: item.insurance_fee_option_id,
                paidFee: Number(item.insurance_fee) || 0,
              });
            }
            for (const target of renewalTargets) {
              const { serviceType, feeOptionId, paidFee } = target;
              try {
                const feeOption = feeOptionId
                  ? await getCalculatedFeeOption(product, feeOptionId, serviceType)
                  : null;
                const years = feeOption ? feeOption.years : 1;
                const renewalAmount = feeOption ? feeOption.price : paidFee;
                if (!(renewalAmount > 0)) {
                  console.error(
                    `⚠️ [Renewal] Bỏ ${serviceType} (order ${order.id}, item ${item.id}): không xác định được số tiền`
                  );
                  continue;
                }
                const service =
                  await ProductServiceManager.findServiceByProductAndUser(
                    item.product_id,
                    order.user_id,
                    serviceType
                  );
                if (service) {
                  await ProductServiceManager.extendService(
                    service.id,
                    years,
                    renewalAmount,
                    order.id,
                    item.id
                  );
                  console.log(
                    `Extended service ${service.id} (${serviceType}) for product ${item.product_id}`
                  );
                } else {
                  const existingRow = await ProductService.findOne({
                    where: { order_item_id: item.id, service_type: serviceType },
                  });
                  if (existingRow) continue;
                  const startDate = nowVn();
                  const endDate = nowVn();
                  endDate.setFullYear(endDate.getFullYear() + years);
                  await ProductService.create({
                    product_id: item.product_id,
                    user_id: order.user_id,
                    order_id: order.id,
                    order_item_id: item.id,
                    service_type: serviceType,
                    start_date: startDate,
                    end_date: endDate,
                    years_paid: years,
                    amount_paid: renewalAmount,
                    status: "active",
                    notes: "Tạo mới khi gia hạn (không tìm thấy gói đang hoạt động)",
                  });
                  console.log(
                    `Created ${serviceType} service for product ${item.product_id} (không có gói cũ để gia hạn)`
                  );
                }
              } catch (extendError) {
                console.error(`Failed to extend ${serviceType} service:`, extendError);
              }
            }
          } else {
            const originalProduct = product;
            if (originalProduct) {
              const uniqueSlugs = await generateUniqueSlug(
                originalProduct.name,
                originalProduct.slug,
                item.quantity
              );
              const newProductIds = [];
              for (let i = 0; i < item.quantity; i++) {
                const newProduct = await Product.create({
                  name: originalProduct.name,
                  slug: uniqueSlugs[i],
                  description: originalProduct.description,
                  price: originalProduct.price,
                  garden_id: originalProduct.garden_id,
                  bed_id: originalProduct.bed_id,
                  cell_id: null,
                  type: originalProduct.type,
                  stock: 1,
                  status: originalProduct.status,
                  birth_date: originalProduct.birth_date,
                  commission_percent: originalProduct.commission_percent,
                  age: originalProduct.age,
                  images: originalProduct.images,
                  is_active: true,
                  user_id: order.user_id,
                  category_id: originalProduct.category_id,
                });
                console.log(
                  `Created new product ${newProduct.id} for user ${order.user_id}`
                );
                newProductIds.push(newProduct.id);
              }
              for (const productId of newProductIds) {
                try {
                  const fakeOrderItem = {
                    ...item.toJSON(),
                    product_id: productId,
                    id: item.id,
                  };
                  const services = await ProductServiceManager.createService(
                    fakeOrderItem,
                    order
                  );
                  console.log(
                    `Created ${services.length} services for product ${productId}`
                  );
                } catch (serviceError) {
                  console.error(
                    "Failed to create product services:",
                    serviceError
                  );
                }
              }
            }
          }
        } else if (item.product_id) {
          const originalProduct = await Product.findByPk(item.product_id);
          if (originalProduct) {
            const uniqueSlugs = await generateUniqueSlug(
              originalProduct.name,
              originalProduct.slug,
              item.quantity
            );
            const newProductIds = [];
            for (let i = 0; i < item.quantity; i++) {
              const newProduct = await Product.create({
                name: originalProduct.name,
                slug: uniqueSlugs[i],
                description: originalProduct.description,
                type: originalProduct.type,
                price: originalProduct.price,
                garden_id: originalProduct.garden_id,
                bed_id: originalProduct.bed_id,
                cell_id: null,
                type: originalProduct.type,
                stock: 1,
                age: originalProduct.age,
                images: originalProduct.images,
                is_active: true,
                user_id: order.user_id,
                status: originalProduct.status,
                birth_date: originalProduct.birth_date,
                commission_percent: originalProduct.commission_percent,
                camera_url: originalProduct.camera_url,
                camera_username: originalProduct.camera_username,
                camera_password: originalProduct.camera_password,
                category_id: originalProduct.category_id,
              });
              console.log(
                `Created new product ${newProduct.id} for user ${order.user_id}`
              );
              newProductIds.push(newProduct.id);
            }
            for (const productId of newProductIds) {
              try {
                const fakeOrderItem = {
                  ...item.toJSON(),
                  product_id: productId,
                  id: item.id,
                };
                const services = await ProductServiceManager.createService(
                  fakeOrderItem,
                  order
                );
                console.log(
                  `Created ${services.length} services for product ${productId}`
                );
              } catch (serviceError) {
                console.error(
                  "Failed to create product services:",
                  serviceError
                );
              }
            }
          }
        }
      }

      try {
        const orderItems = await OrderItem.findAll({
          where: { order_id: order.id },
        });
        
        const itemsForCommission = [];
        for (const item of orderItems) {
          itemsForCommission.push({
            product_id: item.product_id,
            processed_ginseng_product_id: item.processed_ginseng_product_id,
            quantity: item.quantity,
            unit_price: item.unit_price,
          });
        }
        
        try {
          console.log(`[updateOrder] Distributing commission for order #${order.id}, totalAmount=${order.total_amount}`);
          const commissionResult = await CommissionService.distributeCommission(
            order.user_id,
            order.total_amount,
            {
              note: `Khuyến mãi từ đơn hàng #${order.id} (Admin xác nhận)`,
              noteEn: `Promotion from order #${order.id} (Admin confirmed)`,
              orderId: order.id,
              orderNo: order.order_no,
              orderItems: itemsForCommission,
            }
          );
          console.log("Commission distributed:", commissionResult);
        } catch (commissionError) {
          console.error("Commission distribution error:", commissionError);
        }
      } catch (commissionError) {
        console.error("Commission distribution error:", commissionError);
      }

      try {
        const rankResult = await RankService.checkAndUpdateRank(order.user_id);
        console.log("Rank check result after admin confirmation:", rankResult);
      } catch (rankError) {
        console.error("Rank update error:", rankError);
      }
      try {
        const promoResult = await BonusTreePromoService.applyBonusTreePromo(order.id);
        if (promoResult?.applied) {
          console.log(`🎁 [KM] Đơn #${order.id}: bậc ${promoResult.tierPercent}% → tặng ${promoResult.giftGranted} cây, hoàn ${promoResult.pointsRefunded}đ điểm`);
        } else if (
          promoResult?.reason &&
          !["promo_disabled", "below_min_tier", "no_tree_items", "already_granted", "point_payment_not_eligible", "group_incomplete", "promo_ended"].includes(promoResult.reason)
        ) {
          console.error(`⚠️ [KM] Không áp được khuyến mãi đơn #${order.id}: ${promoResult.reason} ${promoResult.error || ""}`);
        }
      } catch (promoError) {
        console.error(`❌ [KM] Lỗi khuyến mãi tặng cây đơn #${order.id}:`, promoError);
      }

    }

    if (status !== undefined && status !== oldStatus) {
      const user = await User.findByPk(order.user_id);
      if (user) {
        sendOrderStatusNotification(order, user, status).catch((err) => {
          console.error("Failed to send order status notification:", err);
        });
      }
    }

    if (didClaimPaidTransition) {
      notifyAdminsAndProvidersOrderPaidSafely(order);
    }

    res.json({
      success: true,
      message: "Cập nhật đơn hàng thành công",
      data: order,
    });
  } catch (error) {
    console.error("Update order error:", error);
    res.status(error.statusCode || 500).json({
      success: false,
      message: error.statusCode ? error.message : "Lỗi server khi cập nhật đơn hàng",
    });
  }
};

export const deleteOrder = async (req, res) => {
  try {
    const orderId = parsePositiveInt(req.params.id);
    if (!orderId) {
      return res.status(400).json({
        success: false,
        message: "ID đơn hàng không hợp lệ",
      });
    }

    const order = await Order.findByPk(orderId);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy đơn hàng",
      });
    }

    await order.destroy();

    res.json({
      success: true,
      message: "Xóa đơn hàng thành công",
    });
  } catch (error) {
    console.error("Delete order error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi xóa đơn hàng",
    });
  }
};

export const payOrder = async (req, res) => {
  try {
    const orderId = parsePositiveInt(req.params.id);
    if (!orderId) {
      return res.status(400).json({
        success: false,
        message: "ID đơn hàng không hợp lệ",
      });
    }

    const order = await Order.findByPk(orderId);
    if (!order) {
      return res
        .status(404)
        .json({ success: false, message: "Không tìm thấy đơn hàng" });
    }

    const elevatedRoles = ["admin", "provider", "staff", "manager"];
    const canManageOrders = elevatedRoles.includes(req.user?.role);
    if (!canManageOrders && Number(order.user_id) !== Number(req.user?.id)) {
      return res.status(403).json({
        success: false,
        message: "Bạn không có quyền thanh toán đơn hàng này",
      });
    }

    let payment_method = null;
    if (order.payment_method_id) {
      payment_method = await PaymentMethod.findByPk(order.payment_method_id, {
        attributes: ["id", "name", "name_en", "code", "image_url"],
      });
    }
    if (!payment_method || !payment_method.code) {
      return res
        .status(400)
        .json({
          success: false,
          message: "Không xác định được phương thức thanh toán",
        });
    }
    const requestedMethod = String(req.body?.method || req.body?.payment_method_code || "").toLowerCase();
    if (["vnpay", "bank", "transfer", "banking"].includes(requestedMethod)
        && payment_method.code.toLowerCase() !== "vnpay") {
      if (!["pending", "banking_transfering"].includes(order.status)) {
        return res.status(400).json({
          success: false,
          message: "Chỉ có thể thanh toán lại cho đơn đang chờ thanh toán.",
        });
      }
      const bankMethod = await PaymentMethod.findOne({ where: { code: "vnpay" } });
      if (bankMethod) {
        order.payment_method_id = bankMethod.id;
        await order.save();
        payment_method = bankMethod;
      }
    }
    if (payment_method.code.toLowerCase() === "point") {
      const promoCount = await CampaignReward.count({
        where: { order_id: order.id, status: { [Op.in]: ["reserved", "claimed"] } },
      });
      const pointOrderItems = await OrderItem.findAll({
        where: { order_id: order.id },
        attributes: ["id", "product_id", "processed_ginseng_product_id"],
      });
      if (!canPayWithPoints({ items: pointOrderItems, isPromo: promoCount > 0 })) {
        return res.status(400).json({
          success: false,
          message: POINT_PAYMENT_TREE_BLOCKED_MESSAGE,
        });
      }
      if (req.pinRequired && !req.pinVerified) {
        return res.status(400).json({
          success: false,
          message: "Vui lòng nhập mã PIN để thanh toán bằng điểm",
          pin_required: true,
        });
      }

      const payTransaction = await sequelize.transaction();
      let walletBalanceAfter = 0;
      try {
        const lockedOrder = await Order.findByPk(order.id, {
          lock: payTransaction.LOCK.UPDATE,
          transaction: payTransaction,
        });
        if (!lockedOrder) {
          await payTransaction.rollback();
          return res
            .status(404)
            .json({ success: false, message: "Không tìm thấy đơn hàng" });
        }
        if (lockedOrder.status !== "pending") {
          await payTransaction.rollback();
          return res.status(400).json({
            success: false,
            message: `Đơn hàng đang ở trạng thái ${lockedOrder.status}, không thể thanh toán lại.`,
          });
        }

        const wallet = await Wallet.findOne({
          where: { user_id: order.user_id },
          lock: payTransaction.LOCK.UPDATE,
          transaction: payTransaction,
        });
        if (!wallet) {
          await payTransaction.rollback();
          return res
            .status(404)
            .json({ success: false, message: "Không tìm thấy ví người dùng" });
        }
        if (wallet.balance < order.total_amount) {
          await payTransaction.rollback();
          return res
            .status(400)
            .json({
              success: false,
              message: "Số dư điểm không đủ để thanh toán",
            });
        }
        wallet.balance -= order.total_amount;
        await wallet.save({ transaction: payTransaction });
        walletBalanceAfter = wallet.balance;
        
        await Transaction.create({
          wallet_id: wallet.id,
          user_id: order.user_id,
          type: "purchase",
          fluctuation_type: "decrease",
          amount: order.total_amount,
          balance_after: wallet.balance,
          status: "completed",
          note: `Thanh toán đơn hàng #${order.id} bằng điểm`,
          note_en: `Payment for order #${order.id} with points`,
          created_at: new Date(),
          updated_at: new Date(),
        }, { transaction: payTransaction });

        const masterWallet = await CommissionService.getMasterWallet(payTransaction);
        const balanceBefore = Number(masterWallet.balance);
        await masterWallet.increment('balance', { by: order.total_amount, transaction: payTransaction });
        await masterWallet.reload({ transaction: payTransaction });

        await MasterWalletLog.create({
          wallet_id: masterWallet.id,
          transaction_type: 'manual_deposit',
          amount: order.total_amount,
          balance_before: balanceBefore,
          balance_after: Number(masterWallet.balance),
          reason: `Nhận thanh toán từ user ${order.user_id}`,
          related_user_id: order.user_id,
          related_order_id: order.id,
          related_commission_log_ids: null,
          created_by: null,
          notes: `Nhận ${order.total_amount} điểm từ thanh toán đơn hàng #${order.id}`
        }, { transaction: payTransaction });

        console.log(`✅ [PaymentByPoints] Cộng ${order.total_amount} điểm vào master wallet. OrderId: ${order.id}, UserId: ${order.user_id}`);

        let userSale = await UserSales.findOne({
          where: { user_id: order.user_id, type: "purchase" },
          transaction: payTransaction,
        });
        if (userSale) {
          await userSale.increment("amount", { by: order.total_amount, transaction: payTransaction });
        } else {
          await UserSales.create({
            user_id: order.user_id,
            amount: order.total_amount,
            type: "purchase",
            note: "Tổng chi tiêu mua hàng",
            product_id: null,
          }, { transaction: payTransaction });
        }

        lockedOrder.status = "paid";
        lockedOrder.paid_at = lockedOrder.paid_at || new Date();
        if (lockedOrder.type === "processed_ginseng") {
          lockedOrder.delivery_status = DEFAULT_PROCESSED_GINSENG_DELIVERY_STATUS;
        }
        await lockedOrder.save({ transaction: payTransaction });
        order.status = lockedOrder.status;
        order.paid_at = lockedOrder.paid_at;
        order.delivery_status = lockedOrder.delivery_status;
        await FirstVerifiedFreeTreeCampaignService.markOrderClaimed(lockedOrder.id, { transaction: payTransaction });
        await finalizeOrderProductReservations(lockedOrder.id, lockedOrder.user_id, payTransaction);

        await payTransaction.commit();
      } catch (payError) {
        await payTransaction.rollback();
        throw payError;
      }

      const orderItems = await OrderItem.findAll({
        where: { order_id: order.id },
      });
      let new_product_ids = [];
        let new_products_info = [];
      for (const item of orderItems) {
        if (item.product_id) {
          const reservedProduct = await Product.findByPk(item.product_id);
          if (
            reservedProduct?.parent_product_id &&
            reservedProduct.inventory_status === PRODUCT_INVENTORY_STATUS.SOLD &&
            reservedProduct.user_id === order.user_id
          ) {
            new_product_ids.push(reservedProduct.id);
            new_products_info.push({
              id: reservedProduct.id,
              garden_id: reservedProduct.garden_id,
              bed_id: reservedProduct.bed_id,
              slug: reservedProduct.slug,
            });
            try {
              await ProductServiceManager.createService(item, order);
            } catch (serviceError) {
              console.error("Failed to create product services:", serviceError);
            }
            continue;
          }
          const productTransaction = await sequelize.transaction();

          try {
            const originalProduct = await Product.findByPk(item.product_id, {
              lock: true,
              transaction: productTransaction,
            });

            if (originalProduct) {
              if (originalProduct.stock < item.quantity) {
                await productTransaction.rollback();
                console.error(
                  `Insufficient stock for product ${originalProduct.name}`
                );
                continue;
              }

              const uniqueSlugs = await generateUniqueSlug(
                originalProduct.name,
                originalProduct.slug,
                item.quantity
              );

              const newProductIds = [];
                const newProducts = [];

              for (let i = 0; i < item.quantity; i++) {
                const newProduct = await Product.create(
                  {
                    name: originalProduct.name,
                    slug: uniqueSlugs[i],
                    description: originalProduct.description,
                    price: originalProduct.price,
                    garden_id: originalProduct.garden_id,
                    bed_id: originalProduct.bed_id,
                    cell_id: null,
                    type: originalProduct.type,
                    stock: 1,
                    age: originalProduct.age,
                    images: originalProduct.images,
                    is_active: true,
                    user_id: order.user_id,
                    category_id: originalProduct.category_id,
                    status: originalProduct.status,
                    birth_date: originalProduct.birth_date,
                    commission_percent: originalProduct.commission_percent,
                    camera_url: originalProduct.camera_url,
                    camera_username: originalProduct.camera_username,
                    camera_password: originalProduct.camera_password,
                  },
                  { transaction: productTransaction }
                );

                console.log(
                  `Created new product ${newProduct.id} for user ${order.user_id}`
                );
                newProductIds.push(newProduct.id);
                  newProducts.push(newProduct);
              }

              await productTransaction.commit();

              for (const productId of newProductIds) {
                try {
                  const fakeOrderItem = {
                    ...item.toJSON(),
                    product_id: productId,
                    id: item.id,
                  };
                  const services = await ProductServiceManager.createService(
                    fakeOrderItem,
                    order
                  );
                  console.log(
                    `Created ${services.length} services for product ${productId}`
                  );
                } catch (serviceError) {
                  console.error(
                    "Failed to create product services:",
                    serviceError
                  );
                }
              }
              new_product_ids = new_product_ids.concat(newProductIds);
                new_products_info = new_products_info.concat(newProducts.map(p => ({ id: p.id, garden_id: p.garden_id, bed_id: p.bed_id, slug: p.slug })));
            } else {
              await productTransaction.rollback();
            }
          } catch (error) {
            await productTransaction.rollback();
            console.error("Error processing product:", error);
          }
        }
      }

      try {
        const orderItems = await OrderItem.findAll({
          where: { order_id: order.id },
        });
        
        const itemsForCommission = [];
        for (const item of orderItems) {
          itemsForCommission.push({
            product_id: item.product_id,
            processed_ginseng_product_id: item.processed_ginseng_product_id,
            quantity: item.quantity,
            unit_price: item.unit_price,
          });
        }
        
        try {
          console.log(`[confirmPaymentByPoints] Distributing commission for order #${order.id}, totalAmount=${order.total_amount}`);
          const commissionResult = await CommissionService.distributeCommission(
            order.user_id,
            order.total_amount,
            {
              note: `Khuyến mãi từ đơn hàng #${order.id}`,
              noteEn: `Promotion from order #${order.id}`,
              orderId: order.id,
              orderNo: order.order_no,
              orderItems: itemsForCommission,
            }
          );
          console.log("Commission distributed:", commissionResult);
        } catch (commissionError) {
          console.error("Commission distribution error:", commissionError);
        }
      } catch (commissionError) {
        console.error("Commission distribution error:", commissionError);
      }

      try {
        const rankResult = await RankService.checkAndUpdateRank(order.user_id);
        console.log("Rank check result:", rankResult);
      } catch (rankError) {
        console.error("Rank update error:", rankError);
      }
      try {
        const promoResult = await BonusTreePromoService.applyBonusTreePromo(order.id);
        if (promoResult?.applied) {
          console.log(`🎁 [KM] Đơn #${order.id}: bậc ${promoResult.tierPercent}% → tặng ${promoResult.giftGranted} cây, hoàn ${promoResult.pointsRefunded}đ điểm`);
        } else if (
          promoResult?.reason &&
          !["promo_disabled", "below_min_tier", "no_tree_items", "already_granted", "point_payment_not_eligible", "group_incomplete", "promo_ended"].includes(promoResult.reason)
        ) {
          console.error(`⚠️ [KM] Không áp được khuyến mãi đơn #${order.id}: ${promoResult.reason} ${promoResult.error || ""}`);
        }
      } catch (promoError) {
        console.error(`❌ [KM] Lỗi khuyến mãi tặng cây đơn #${order.id}:`, promoError);
      }


      sendOrderStatusNotification(order, req.user, "paid").catch((err) => {
        console.error("Failed to send order paid notification:", err);
      });

      notifyAdminsAndProvidersOrderPaidSafely(order);

      return res.json({
        success: true,
        message:
          "Thanh toán bằng điểm thành công, đơn hàng đã được thanh toán.",
        data: {
          order_id: order.id,
          amount: order.total_amount,
          balance_after: walletBalanceAfter,
            new_product_ids,
            new_products_info,
        },
      });
    }
    if (payment_method.code.toLowerCase() === "vnpay") {
      if (["paid", "processing", "completed"].includes(order.status)) {
        return res.status(200).json({
          success: true,
          already_paid: true,
          message: "Đơn hàng này đã được thanh toán thành công trước đó.",
          data: { order_id: order.id, status: order.status },
        });
      }
      order.status = "pending";
      await order.save();

      const [bankCodeSetting, bankAccountSetting, bankAccountNameSetting] =
        await Promise.all([
          Setting.findOne({ where: { key: "bank_code" } }),
          Setting.findOne({ where: { key: "bank_account" } }),
          Setting.findOne({ where: { key: "bank_account_name" } }),
        ]);
      if (!bankCodeSetting || !bankAccountSetting || !bankAccountNameSetting) {
        return res
          .status(500)
          .json({
            success: false,
            message: "Thiếu thông tin ngân hàng trong Setting.",
          });
      }
      const bank_code = bankCodeSetting.value;
      const bank_account = bankAccountSetting.value;
      const bank_account_name = bankAccountNameSetting.value;
      const description = `ORDER:${order.id}`;
      const vietqrLink = `https://img.vietqr.io/image/${bank_code}-${bank_account}-compact2.jpg?amount=${
        order.total_amount
      }&addInfo=${encodeURIComponent(
        description
      )}&accountName=${encodeURIComponent(bank_account_name)}`;

      const sepayCheckoutUrl = `${process.env.BACKEND_URL || 'http://localhost:8081'}/api/payments/sepay/redirect?orderId=${order.id}`;

      return res.json({
        success: true,
        message:
          "Tạo QR thanh toán thành công. Sau khi chuyển khoản, vui lòng chờ hệ thống tự động xác nhận hoặc admin xác nhận.",
        data: {
          order_id: order.id,
          vietqrLink,
          bank_code,
          bank_account,
          bank_account_name,
          amount: order.total_amount,
          description,
          order_status: "pending",
          sepayCheckoutUrl,
          note: "Vui lòng chuyển đúng số tiền và nội dung trong ngày. Bạn có thể quét mã QR để chuyển khoản hoặc nhấn vào liên kết để thanh toán trực tuyến.",
        },
      });
    }
    if (payment_method.code.toLowerCase() === "cod") {
      order.status = "pending";
      await order.save();

      return res.json({
        success: true,
        message:
          "Đơn hàng đã được tạo. Thanh toán khi giao hàng. Vui lòng chờ admin xác nhận.",
        data: {
          order_id: order.id,
          order_no: order.order_no,
          amount: order.total_amount,
          payment_method: "ship",
          order_status: "pending",
          note: "Thanh toán khi giao hàng",
        },
      });
    }
    return res
      .status(400)
      .json({
        success: false,
        message: "Phương thức thanh toán không được hỗ trợ",
      });
  } catch (error) {
    console.error("Pay order error:", error);
    res
      .status(500)
      .json({ success: false, message: "Lỗi server khi thanh toán đơn hàng" });
  }
};

export const createOrderFromProduct = async (req, res) => {
  const transaction = await sequelize.transaction();

  try {
    const {
      product_id,
      quantity = 1,
      payment_method_id,
      care_fee_option_id,
      insurance_fee_option_id,
    } = req.body;

    if (!product_id || !payment_method_id) {
      await transaction.rollback();
      return res.status(400).json({
        success: false,
        message: "product_id và payment_method_id là bắt buộc",
      });
    }

    const product = await Product.findOne({
      where: {
        id: product_id,
        is_active: true,
      },
    });

    if (!product) {
      await transaction.rollback();
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy sản phẩm hoặc sản phẩm không hoạt động",
      });
    }

    if (req.body.terms_accepted !== true) {
      await transaction.rollback();
      return rejectMissingTreeContract(res);
    }

    if (product.stock < quantity) {
      await transaction.rollback();
      return res.status(400).json({
        success: false,
        message: `Không đủ số lượng sản phẩm. Còn lại: ${product.stock}`,
      });
    }

    const paymentMethod = await PaymentMethod.findByPk(payment_method_id);
    if (!paymentMethod) {
      await transaction.rollback();
      return res.status(404).json({
        success: false,
        message: "Phương thức thanh toán không tồn tại",
      });
    }
    if (paymentMethod.active === false) {
      await transaction.rollback();
      return res.status(400).json({
        success: false,
        message: "Phương thức thanh toán này hiện không còn được áp dụng. Vui lòng chọn phương thức khác.",
      });
    }

    const feeValidation = await validateSelectedFeeOptions(product, care_fee_option_id, insurance_fee_option_id);
    if (!feeValidation.success) {
      await transaction.rollback();
      return res.status(400).json({ success: false, message: feeValidation.message });
    }

    const productLine = await calculateProductOrderLine({
      userId: req.user.id,
      product,
      quantity,
      careFeeOptionId: care_fee_option_id,
      insuranceFeeOptionId: insurance_fee_option_id,
      transaction,
      allowCampaign: true,
    });
    const subtotal = Number(productLine.line_total) || 0;
    const orderVatAmount = Number(productLine.vat_amount) || 0;
    let shippingFee = 0;
    const totalAmount = Number(subtotal) + Number(orderVatAmount) + Number(shippingFee);

    if (paymentMethod.code.toLowerCase() === "point") {
      if (!(Number(productLine?.discount_amount) > 0)) {
        await transaction.rollback();
        return res.status(400).json({
          success: false,
          message: "Chỉ sản phẩm khuyến mại mới được thanh toán bằng điểm. Vui lòng chọn phương thức khác.",
        });
      }
      const userWallet = await Wallet.findOne({
        where: { user_id: req.user.id },
      });
      if (!userWallet || Number(userWallet.balance) < totalAmount) {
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
      type: "product",
      order_no: orderNo,
      total_amount: totalAmount,
      subtotal: subtotal,
      vat_amount: orderVatAmount,
      shipping_fee: shippingFee,
      payment_method_id: payment_method_id,
      status: "pending",
      customer_name: req.body.customer_name || "",
      customer_phone: req.body.customer_phone || "",
      customer_email: req.body.customer_email || "",
      shipping_address: req.body.shipping_address || "",
      created_at: new Date(),
      updated_at: new Date(),
      ...getTermsAcceptancePayload(req.body.terms_accepted),
    };

    const order = await Order.create(orderData, { transaction });
    if (productLine.discount_amount > 0) {
      await FirstVerifiedFreeTreeCampaignService.reserveReward({
        userId: req.user.id,
        orderId: order.id,
        productId: product.id,
        discountAmount: productLine.discount_amount,
        metadata: productLine.metadata,
        transaction,
      });
    }

    const reservation = await reserveTreeProducts({
      sourceProductId: product.id,
      quantity,
      orderId: order.id,
      transaction,
    });
    if (!reservation.success) {
      await transaction.rollback();
      return res.status(400).json({ success: false, message: reservation.message });
    }

    const unitPrice = productLine.unit_price;
    if (reservation.legacy) {
      await OrderItem.create(
        {
          order_id: order.id,
          product_id: product.id,
          source_product_id: product.id,
          quantity,
          unit_price: unitPrice,
          total_price: Number(subtotal) || 0,
          care_fee: productLine.care_fee || 0,
          insurance_fee: productLine.insurance_fee || 0,
          vat_amount: orderVatAmount,
          plant_vat: productLine.plant_vat || 0,
          care_vat: productLine.care_vat || 0,
          insurance_vat: productLine.insurance_vat || 0,
          care_fee_option_id: care_fee_option_id || null,
          insurance_fee_option_id: insurance_fee_option_id || null,
          created_at: new Date(),
          updated_at: new Date(),
        },
        { transaction }
      );
    } else {
      let discountRemaining = Number(productLine.discount_amount || 0);
      for (const reservedProduct of reservation.reservedProducts) {
        const unitDiscount = Math.min(discountRemaining, unitPrice);
        const totalPrice = unitPrice - unitDiscount;
        discountRemaining -= unitDiscount;
        await OrderItem.create(
          {
            order_id: order.id,
            product_id: reservedProduct.id,
            source_product_id: product.id,
            quantity: 1,
            unit_price: unitPrice,
            total_price: totalPrice,
            care_fee: productLine.care_fee || 0,
            insurance_fee: productLine.insurance_fee || 0,
            vat_amount: Math.round(orderVatAmount / quantity),
            plant_vat: Math.round((productLine.plant_vat || 0) / quantity),
            care_vat: Math.round((productLine.care_vat || 0) / quantity),
            insurance_vat: Math.round((productLine.insurance_vat || 0) / quantity),
            care_fee_option_id: care_fee_option_id || null,
            insurance_fee_option_id: insurance_fee_option_id || null,
            created_at: new Date(),
            updated_at: new Date(),
          },
          { transaction }
        );
      }
    }

    await transaction.commit();

    try {
      const newOrder = await Order.findByPk(order.id, {
        include: [
          {
            model: OrderItem,
            include: [{ model: Product }],
          },
        ],
      });

      notifyOrderCreatedSafely(order, req.user);
      notifyAdminsAboutQRPaymentOrderSafely(order);

      res.status(201).json({
        success: true,
        message: "Tạo đơn hàng từ sản phẩm thành công",
        data: newOrder,
      });
    } catch (fetchError) {
      console.error("Fetch order error:", fetchError);
      res.status(201).json({
        success: true,
        message: "Tạo đơn hàng thành công",
        data: { order_id: order.id },
      });
    }
  } catch (error) {
    if (!transaction.finished) {
      await transaction.rollback();
    }
    console.error("Create order from product error:", error);
    if (error?.message === "FIRST_VERIFIED_FREE_TREE_ALREADY_USED") {
      return res.status(409).json({ success: false, message: "Bạn đã nhận cây tặng của chương trình rồi." });
    }
    if (error?.message === "FIRST_VERIFIED_FREE_TREE_NO_AVAILABLE_SLOTS") {
      return res.status(409).json({ success: false, message: "Chương trình tặng cây đã hết suất." });
    }
    res.status(500).json({
      success: false,
      message: "Lỗi server khi tạo đơn hàng từ sản phẩm",
    });
  }
};

export const createOrderFromProcessedGinseng = async (req, res) => {
  const transaction = await sequelize.transaction();

  try {
    const {
      processed_ginseng_product_id,
      quantity = 1,
      payment_method_id,
    } = req.body;

    if (!processed_ginseng_product_id || !payment_method_id) {
      await transaction.rollback();
      return res.status(400).json({
        success: false,
        message:
          "processed_ginseng_product_id và payment_method_id là bắt buộc",
      });
    }

    const product = await ProcessedGinsengProduct.findOne({
      where: {
        id: processed_ginseng_product_id,
        is_active: true,
      },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    if (!product) {
      await transaction.rollback();
      return res.status(404).json({
        success: false,
        message:
          "Không tìm thấy sản phẩm sâm chế biến hoặc sản phẩm không hoạt động",
      });
    }

    if (product.stock < quantity) {
      await transaction.rollback();
      return res.status(400).json({
        success: false,
        message: `Không đủ số lượng sản phẩm. Còn lại: ${product.stock}`,
      });
    }

    const paymentMethod = await PaymentMethod.findByPk(payment_method_id);
    if (!paymentMethod || !paymentMethod.active) {
      await transaction.rollback();
      return res.status(400).json({
        success: false,
        message: "Phương thức thanh toán không hợp lệ",
      });
    }
    const subtotal = product.price * quantity;
    const vatProcessedPercent = await getVatProcessedPercent();
    const processedVatAmount = Math.round(subtotal * (vatProcessedPercent / 100));

    let shippingFeeValue = 0;
    let shippingFeeId = req.body.shipping_fee_id;
    if (shippingFeeId) {
      const feeObj = await ShippingFee.findByPk(shippingFeeId);
      if (feeObj) {
        shippingFeeValue = Number(feeObj.price) || 0;
      }
    }
    const totalAmount = Number(subtotal) + Number(processedVatAmount) + Number(shippingFeeValue);

    if (isPointPaymentCode(paymentMethod.code)) {
      const userWallet = await Wallet.findOne({ where: { user_id: req.user.id } });
      if (!userWallet || Number(userWallet.balance) < totalAmount) {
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
      vat_amount: processedVatAmount,
      shipping_fee: shippingFeeValue,
      shipping_fee_id: shippingFeeId || null,
      delivery_status: null,
      payment_method_id: payment_method_id,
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
      processed_ginseng_product_id: product.id,
      quantity: quantity,
      unit_price: product.price,
      total_price: Number(subtotal) || 0,
      vat_amount: processedVatAmount,
      plant_vat: processedVatAmount,
      care_vat: 0,
      insurance_vat: 0,
      created_at: new Date(),
      updated_at: new Date(),
    };

    await OrderItem.create(orderItemData, { transaction });

    await product.decrement('stock', { by: quantity, transaction });

    await transaction.commit();

    notifyOrderCreatedSafely(order, req.user);
    notifyAdminsAboutQRPaymentOrderSafely(order);

    try {
      const newOrder = await Order.findByPk(order.id, {
        include: [
          {
            model: OrderItem,
            include: [{ model: ProcessedGinsengProduct }],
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
        data: { order_id: order.id },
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
    });
  }
};
