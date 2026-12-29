import {
  Product,
  Cell,
  Beds,
  Garden,
  Order,
  OrderItem,
  PaymentMethod,
} from "../models/index.js";
import { sequelize } from "../config/database.js";
import { Op } from "sequelize";
import { calculateOrderItemWithVAT } from "../services/ProductFeeCalculator.js";
import {
  PRODUCT_INVENTORY_STATUS,
  releaseOrderProductReservations,
  syncParentStock,
} from "../services/ProductInventoryService.js";
import { isAreaTransferPaymentCode } from "../helpers/paymentMethodCodes.js";

const MAX_ORDER_VALUE = 500_000_000;
const MAX_TREES_PER_REQUEST = 5000;
const GARDEN_PAYMENT_TIMEOUT_MIN = 5;
const BED_PAYMENT_TIMEOUT_MIN = 15;

const TREE_CONTRACT_VERSION = "ginseng-purchase-care-v1-2026-06-02";
const TREE_CONTRACT_DOCUMENT_URL =
  process.env.TREE_CONTRACT_DOCUMENT_URL ||
  "/contracts/hop-dong-mua-ban-ky-gui-cham-soc-sam-ngoc-linh.html";

const findAreaTrees = async ({ bedId, gardenId, transaction = null, lock = false }) => {
  const cellInclude = {
    model: Cell,
    required: true,
    attributes: ["id", "number", "bed_id"],
    where: bedId ? { bed_id: bedId } : undefined,
    include: [
      {
        model: Beds,
        required: true,
        attributes: ["id", "name", "garden_id"],
        where: gardenId ? { garden_id: gardenId } : undefined,
        include: [{ model: Garden, required: true, attributes: ["id", "name"] }],
      },
    ],
  };
  return Product.findAll({
    where: {
      type: "garden_plant",
      is_active: true,
      is_locked: false,
      is_disputed: false,
      parent_product_id: { [Op.ne]: null },
      inventory_status: PRODUCT_INVENTORY_STATUS.AVAILABLE,
      reserved_order_id: null,
      birth_date: { [Op.ne]: null },
      [Op.or]: [
        { status: null },
        { status: { [Op.ne]: "harvested" } },
      ],
    },
    include: [cellInclude],
    order: [["id", "ASC"]],
    limit: MAX_TREES_PER_REQUEST + 1,
    transaction,
    lock: lock && transaction ? transaction.LOCK.UPDATE : undefined,
  });
};

const priceTrees = async (trees) => {
  const cache = new Map();
  const priced = [];
  for (const tree of trees) {
    const key = String(tree.birth_date);
    let line = cache.get(key);
    if (!line) {
      line = await calculateOrderItemWithVAT(tree, 1);
      cache.set(key, line);
    }
    priced.push({ tree, line });
  }
  return priced;
};

const chunkTrees = (priced) => {
  const chunks = [];
  let current = { items: [], subtotal: 0, vat: 0, total: 0 };
  for (const item of priced) {
    const itemTotal = Number(item.line.totalWithVat) || 0;
    if (current.items.length > 0 && current.total + itemTotal > MAX_ORDER_VALUE) {
      chunks.push(current);
      current = { items: [], subtotal: 0, vat: 0, total: 0 };
    }
    current.items.push(item);
    current.subtotal += Number(item.line.subtotal) || 0;
    current.vat += Number(item.line.vatAmount) || 0;
    current.total += itemTotal;
  }
  if (current.items.length > 0) chunks.push(current);
  return chunks;
};

const parseAreaParams = (source) => {
  const bedId = Number(source.bed_id) || null;
  const gardenId = Number(source.garden_id) || null;
  return { bedId, gardenId };
};

export const getAreaOrderPreview = async (req, res) => {
  try {
    const { bedId, gardenId } = parseAreaParams(req.query);
    if (!bedId && !gardenId) {
      return res.status(400).json({ success: false, message: "Cần bed_id (luống) hoặc garden_id (vườn)" });
    }

    const trees = await findAreaTrees({ bedId, gardenId });
    if (trees.length === 0) {
      return res.status(404).json({ success: false, message: "Khu vực này không còn cây nào có thể mua" });
    }
    if (trees.length > MAX_TREES_PER_REQUEST) {
      return res.status(400).json({ success: false, message: `Khu vực vượt quá ${MAX_TREES_PER_REQUEST} cây/lần mua — vui lòng mua theo từng luống` });
    }

    const priced = await priceTrees(trees);
    const chunks = chunkTrees(priced);
    const total = chunks.reduce((s, c) => s + c.total, 0);
    const area = trees[0].Cell?.Bed || trees[0].Cell?.Beds;
    const gardenName = area?.Garden?.name || null;

    const byYear = new Map();
    for (const { tree, line } of priced) {
      const y = new Date(tree.birth_date).getFullYear();
      const cur = byYear.get(y) || { year: y, tree_count: 0, total: 0 };
      cur.tree_count += 1;
      cur.total += Number(line.totalWithVat) || 0;
      byYear.set(y, cur);
    }
    const ageSummary = [...byYear.values()].sort((a, b) => b.year - a.year);

    return res.json({
      success: true,
      data: {
        bed_id: bedId,
        garden_id: gardenId,
        garden_name: gardenName,
        age_summary: ageSummary,
        tree_count: trees.length,
        subtotal: chunks.reduce((s, c) => s + c.subtotal, 0),
        vat_amount: chunks.reduce((s, c) => s + c.vat, 0),
        total_amount: total,
        will_split: chunks.length > 1,
        order_count: chunks.length,
        orders_preview: chunks.map((c, i) => ({
          index: i + 1,
          tree_count: c.items.length,
          total_amount: c.total,
        })),
        max_order_value: MAX_ORDER_VALUE,
      },
    });
  } catch (error) {
    console.error("Area order preview error:", error);
    return res.status(500).json({ success: false, message: "Lỗi server khi xem trước đơn mua theo khu vực" });
  }
};

export const createAreaOrder = async (req, res) => {
  const transaction = await sequelize.transaction();
  try {
    const { bedId, gardenId } = parseAreaParams(req.body);
    const { payment_method_id } = req.body;

    if (!bedId && !gardenId) {
      await transaction.rollback();
      return res.status(400).json({ success: false, message: "Cần bed_id (luống) hoặc garden_id (vườn)" });
    }
    if (!payment_method_id) {
      await transaction.rollback();
      return res.status(400).json({ success: false, message: "payment_method_id là bắt buộc" });
    }
    if (req.body.terms_accepted !== true) {
      await transaction.rollback();
      return res.status(400).json({
        success: false,
        message: "Vui lòng đọc và đồng ý hợp đồng mua bán, chăm sóc cây trước khi đặt mua",
      });
    }

    const paymentMethod = await PaymentMethod.findByPk(payment_method_id, { transaction });
    if (!paymentMethod) {
      await transaction.rollback();
      return res.status(404).json({ success: false, message: "Phương thức thanh toán không tồn tại" });
    }
    if (paymentMethod.active === false) {
      await transaction.rollback();
      return res.status(400).json({ success: false, message: "Phương thức thanh toán này hiện không còn được áp dụng. Vui lòng chọn phương thức khác." });
    }
    if (!isAreaTransferPaymentCode(paymentMethod.code)) {
      await transaction.rollback();
      return res.status(400).json({ success: false, message: "Mua theo luống/vườn chỉ hỗ trợ thanh toán chuyển khoản" });
    }

    const trees = await findAreaTrees({ bedId, gardenId, transaction, lock: true });
    if (trees.length === 0) {
      await transaction.rollback();
      return res.status(404).json({ success: false, message: "Khu vực này không còn cây nào có thể mua" });
    }
    if (trees.length > MAX_TREES_PER_REQUEST) {
      await transaction.rollback();
      return res.status(400).json({ success: false, message: `Khu vực vượt quá ${MAX_TREES_PER_REQUEST} cây/lần mua — vui lòng mua theo từng luống` });
    }

    const priced = await priceTrees(trees);
    const chunks = chunkTrees(priced);

    const termsPayload = {
      terms_accepted_at: new Date(),
      terms_version: TREE_CONTRACT_VERSION,
      terms_document_url: TREE_CONTRACT_DOCUMENT_URL,
    };

    const groupTag = `AREA${Date.now()}`;
    const createdOrders = [];
    for (let i = 0; i < chunks.length; i++) {
      const chunk = chunks[i];
      const orderNo = `ORD${Date.now()}${Math.floor(Math.random() * 1000)}G${i + 1}`;
      const order = await Order.create(
        {
          user_id: req.user.id,
          type: "product",
          order_no: orderNo,
          total_amount: chunk.total,
          subtotal: chunk.subtotal,
          vat_amount: chunk.vat,
          shipping_fee: 0,
          payment_method_id,
          status: "pending",
          customer_name: req.body.customer_name || "",
          customer_phone: req.body.customer_phone || "",
          customer_email: req.body.customer_email || "",
          shipping_address: req.body.shipping_address || "",
          note: `Mua theo ${bedId ? "luống" : "vườn"} — nhóm ${groupTag} — đơn ${i + 1}/${chunks.length}`,
          created_at: new Date(),
          updated_at: new Date(),
          ...termsPayload,
        },
        { transaction }
      );

      for (const { tree, line } of chunk.items) {
        await OrderItem.create(
          {
            order_id: order.id,
            product_id: tree.id,
            source_product_id: tree.parent_product_id,
            quantity: 1,
            unit_price: Number(line.subtotal) || 0,
            total_price: Number(line.subtotal) || 0,
            care_fee: Number(line.careFee) || 0,
            insurance_fee: Number(line.insuranceFee) || 0,
            vat_amount: Number(line.vatAmount) || 0,
            plant_vat: Number(line.plantVat) || 0,
            care_vat: Number(line.careVat) || 0,
            insurance_vat: Number(line.insuranceVat) || 0,
            created_at: new Date(),
            updated_at: new Date(),
          },
          { transaction }
        );
        await tree.update(
          {
            inventory_status: PRODUCT_INVENTORY_STATUS.RESERVED,
            reserved_order_id: order.id,
            reserved_at: new Date(),
          },
          { transaction }
        );
      }

      createdOrders.push({
        id: order.id,
        order_no: order.order_no,
        tree_count: chunk.items.length,
        subtotal: chunk.subtotal,
        vat_amount: chunk.vat,
        total_amount: chunk.total,
      });
    }

    const parentIds = [...new Set(trees.map((t) => t.parent_product_id).filter(Boolean))];
    for (const parentId of parentIds) {
      await syncParentStock(parentId, transaction);
    }

    await transaction.commit();

    return res.status(201).json({
      success: true,
      message:
        chunks.length > 1
          ? `Đã tạo ${chunks.length} đơn thanh toán (tổng > 500 triệu được chia nhỏ). Vui lòng thanh toán trong ${bedId ? BED_PAYMENT_TIMEOUT_MIN : GARDEN_PAYMENT_TIMEOUT_MIN} phút — quá hạn đơn tự hủy để nhả cây.`
          : `Tạo đơn thành công. Vui lòng thanh toán trong ${bedId ? BED_PAYMENT_TIMEOUT_MIN : GARDEN_PAYMENT_TIMEOUT_MIN} phút — quá hạn đơn tự hủy để nhả cây.`,
      data: {
        group: groupTag,
        bed_id: bedId,
        garden_id: gardenId,
        payment_timeout_minutes: bedId ? BED_PAYMENT_TIMEOUT_MIN : GARDEN_PAYMENT_TIMEOUT_MIN,
        tree_count: trees.length,
        total_amount: createdOrders.reduce((s, o) => s + o.total_amount, 0),
        order_count: createdOrders.length,
        orders: createdOrders,
      },
    });
  } catch (error) {
    if (!transaction.finished) await transaction.rollback();
    console.error("Create area order error:", error);
    return res.status(500).json({ success: false, message: "Lỗi server khi tạo đơn mua theo khu vực" });
  }
};

export const sweepExpiredAreaOrders = async () => {
  try {
    const now = Date.now();
    const expired = await Order.findAll({
      where: {
        status: "pending",
        [Op.or]: [
          {
            note: { [Op.like]: "Mua theo vườn%" },
            created_at: { [Op.lt]: new Date(now - GARDEN_PAYMENT_TIMEOUT_MIN * 60 * 1000) },
          },
          {
            note: { [Op.like]: "Mua theo luống%" },
            created_at: { [Op.lt]: new Date(now - BED_PAYMENT_TIMEOUT_MIN * 60 * 1000) },
          },
        ],
      },
      limit: 50,
    });
    for (const order of expired) {
      const t = await sequelize.transaction();
      try {
        const locked = await Order.findByPk(order.id, { transaction: t, lock: t.LOCK.UPDATE });
        if (!locked || locked.status !== "pending") {
          await t.rollback();
          continue;
        }
        await releaseOrderProductReservations(order.id, t);
        await locked.update(
          {
            status: "cancelled",
            note: `${locked.note || ""} | Tự hủy ${new Date().toISOString()} — quá hạn thanh toán`,
          },
          { transaction: t }
        );
        await t.commit();
        console.log(`🕐 [AreaOrder] Tự hủy đơn quá hạn #${order.id} (${order.order_no}) — đã nhả cây`);
      } catch (err) {
        if (!t.finished) await t.rollback();
        console.error(`[AreaOrder] Lỗi tự hủy đơn #${order.id}:`, err.message);
      }
    }
  } catch (err) {
    console.error("[AreaOrder] sweepExpiredAreaOrders error:", err.message);
  }
};

let areaOrderSweepTimer = null;

export const startAreaOrderExpiryScheduler = () => {
  if (areaOrderSweepTimer) return areaOrderSweepTimer;
  areaOrderSweepTimer = setInterval(sweepExpiredAreaOrders, 60 * 1000);
  areaOrderSweepTimer.unref?.();
  console.log("[AreaOrder] Expiry scheduler started (interval: 60s).");
  return areaOrderSweepTimer;
};
