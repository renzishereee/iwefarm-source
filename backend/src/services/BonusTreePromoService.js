import { Op } from 'sequelize';
import {
  BonusTreeReward,
  Order,
  OrderItem,
  PaymentMethod,
  Product,
  ProductService,
  Setting,
  Transaction,
  Wallet,
} from '../models/index.js';
import {
  PRODUCT_INVENTORY_STATUS,
  syncParentStock,
} from './ProductInventoryService.js';

const DEFAULT_TIERS = [
  { min_total: 20_000_000, percent: 10 },
  { min_total: 50_000_000, percent: 15 },
  { min_total: 100_000_000, percent: 20 },
  { min_total: 200_000_000, percent: 25 },
  { min_total: 500_000_000, percent: 30 },
];

const parseBoolean = (value) =>
  value === true || value === 1 || ['true', '1', 'yes', 'on'].includes(String(value || '').trim().toLowerCase());

const parseJson = (value, fallback) => {
  try {
    const parsed = typeof value === 'string' ? JSON.parse(value) : value;
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
};

const parseDate = (value) => {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

const number = (value) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

export const getBonusTreePromoConfig = async ({ transaction = null, now = new Date() } = {}) => {
  const keys = [
    'bonus_tree_promo_enabled',
    'bonus_tree_promo_start_at',
    'bonus_tree_promo_end_at',
    'bonus_tree_promo_tiers',
    'bonus_tree_promo_image_url',
  ];
  const rows = await Setting.findAll({ where: { key: { [Op.in]: keys } }, transaction });
  const values = Object.fromEntries(rows.map((row) => [row.key, row.value]));
  const startAt = parseDate(values.bonus_tree_promo_start_at);
  const endAt = parseDate(values.bonus_tree_promo_end_at);
  const enabledByFlag = parseBoolean(values.bonus_tree_promo_enabled);
  const enabled =
    enabledByFlag &&
    (!startAt || now >= startAt) &&
    (!endAt || now <= endAt);
  const rawTiers = parseJson(values.bonus_tree_promo_tiers, DEFAULT_TIERS);
  const tiers = (Array.isArray(rawTiers) ? rawTiers : DEFAULT_TIERS)
    .map((tier) => ({
      min_total: Math.max(0, Math.round(number(tier?.min_total))),
      percent: Math.max(0, number(tier?.percent)),
    }))
    .filter((tier) => tier.min_total > 0 && tier.percent > 0)
    .sort((a, b) => a.min_total - b.min_total);

  return {
    enabled,
    configured_enabled: enabledByFlag,
    start_at: startAt,
    end_at: endAt,
    tiers,
    image_url: values.bonus_tree_promo_image_url || null,
    note_gift: 'Cây tặng cùng loại, cùng tuổi và đã bao gồm phí chăm sóc, bảo vệ.',
    note_remainder: 'Phần quà chưa đủ một cây được hoàn vào ví điểm iWE FARM.',
  };
};

export const calculateBonusTreeReward = ({ total, lines, config, paymentMethodCode = null }) => {
  const normalizedLines = (Array.isArray(lines) ? lines : [])
    .map((line) => ({
      source_product_id: line?.source_product_id ? Number(line.source_product_id) : null,
      age: line?.age == null ? null : Number(line.age),
      qty: Math.max(0, Math.floor(number(line?.qty))),
      unit_paid: Math.max(0, number(line?.unit_paid)),
    }))
    .filter((line) => line.qty > 0);
  const boughtTrees = normalizedLines.reduce((sum, line) => sum + line.qty, 0);
  const disabled =
    !config?.enabled ||
    String(paymentMethodCode || '').toLowerCase() === 'point' ||
    boughtTrees === 0;
  if (disabled) {
    return {
      enabled: false,
      tier_percent: 0,
      bought_trees: boughtTrees,
      gift_trees: 0,
      total_trees: boughtTrees,
      points_refund: 0,
      allocations: [],
    };
  }

  const orderTotal = Math.max(0, number(total));
  const tier = [...(config.tiers || [])].reverse().find((item) => orderTotal >= item.min_total);
  if (!tier) {
    return {
      enabled: true,
      tier_percent: 0,
      bought_trees: boughtTrees,
      gift_trees: 0,
      total_trees: boughtTrees,
      points_refund: 0,
      allocations: [],
    };
  }

  const fallbackUnitPaid = boughtTrees > 0 ? orderTotal / boughtTrees : 0;
  const paidTreeValue = normalizedLines.reduce(
    (sum, line) => sum + line.qty * (line.unit_paid || fallbackUnitPaid),
    0,
  );
  const weightedUnitPaid = boughtTrees > 0 ? paidTreeValue / boughtTrees : fallbackUnitPaid;
  const rawAllocations = normalizedLines.map((line, index) => {
    const exactGift = line.qty * number(tier.percent) / 100;
    return {
      ...line,
      index,
      exact_gift: exactGift,
      gift_qty: Math.floor(exactGift),
    };
  });
  const exactGiftTotal = boughtTrees * number(tier.percent) / 100;
  const giftTrees = Math.floor(exactGiftTotal);
  let giftsToDistribute = giftTrees - rawAllocations.reduce((sum, line) => sum + line.gift_qty, 0);

  for (const allocation of [...rawAllocations].sort((a, b) => {
    const fractionDiff =
      (b.exact_gift - Math.floor(b.exact_gift)) -
      (a.exact_gift - Math.floor(a.exact_gift));
    return fractionDiff || a.index - b.index;
  })) {
    if (giftsToDistribute <= 0) break;
    allocation.gift_qty += 1;
    giftsToDistribute -= 1;
  }

  const pointsRefund = Math.round((exactGiftTotal - giftTrees) * weightedUnitPaid);
  const allocations = rawAllocations.map(({ index, exact_gift, ...line }, allocationIndex) => ({
    ...line,
    fractional_refund: allocationIndex === 0 ? pointsRefund : 0,
  }));

  return {
    enabled: true,
    tier_percent: number(tier.percent),
    bought_trees: boughtTrees,
    gift_trees: giftTrees,
    total_trees: boughtTrees + giftTrees,
    points_refund: pointsRefund,
    allocations,
  };
};

const getAreaGroup = (note) => String(note || '').match(/nhóm (AREA\d+)/i)?.[1] || null;

const getPaidOrderContext = async (orderId, transaction) => {
  const order = await Order.findByPk(orderId, { transaction });
  if (!order || order.status !== 'paid' || order.type !== 'product') return null;

  const areaGroup = getAreaGroup(order.note);
  let orders = [order];
  if (areaGroup) {
    const siblings = await Order.findAll({
      where: { note: { [Op.like]: `%nhóm ${areaGroup}%` } },
      transaction,
      lock: transaction ? transaction.LOCK.UPDATE : undefined,
    });
    if (!siblings.length || siblings.some((item) => item.status !== 'paid')) return null;
    orders = siblings;
  }

  const paymentMethod = order.payment_method_id
    ? await PaymentMethod.findByPk(order.payment_method_id, { transaction })
    : null;
  if (String(paymentMethod?.code || '').toLowerCase() === 'point') return null;

  const orderIds = orders.map((item) => item.id);
  const items = await OrderItem.findAll({
    where: {
      order_id: { [Op.in]: orderIds },
      product_id: { [Op.ne]: null },
      is_gift: false,
    },
    include: [{ model: Product, attributes: ['id', 'age', 'parent_product_id'] }],
    transaction,
  });
  const bySource = new Map();
  for (const item of items) {
    const sourceId = Number(item.source_product_id || item.Product?.parent_product_id);
    if (!sourceId) continue;
    const current = bySource.get(sourceId) || {
      source_product_id: sourceId,
      age: item.Product?.age ?? null,
      qty: 0,
      paid: 0,
    };
    current.qty += Number(item.quantity) || 1;
    current.paid += Number(item.total_price || 0) + Number(item.vat_amount || 0);
    bySource.set(sourceId, current);
  }
  const lines = [...bySource.values()].map((line) => ({
    source_product_id: line.source_product_id,
    age: line.age,
    qty: line.qty,
    unit_paid: line.qty ? line.paid / line.qty : 0,
  }));
  return {
    anchorOrder: order,
    orders,
    rewardKey: areaGroup ? `area:${areaGroup}` : `order:${order.id}`,
    total: orders.reduce((sum, item) => sum + Number(item.total_amount || 0), 0),
    lines,
  };
};

export const applyBonusTreeRewardForPaidOrder = async (orderId, { transaction = null } = {}) => {
  const config = await getBonusTreePromoConfig({ transaction });
  if (!config.enabled) return { applied: false, reason: 'disabled' };
  const context = await getPaidOrderContext(orderId, transaction);
  if (!context) return { applied: false, reason: 'not_ready_or_not_eligible' };

  const calculated = calculateBonusTreeReward({
    total: context.total,
    lines: context.lines,
    config,
    paymentMethodCode: 'banking',
  });
  if (!calculated.enabled || (calculated.gift_trees === 0 && calculated.points_refund === 0)) {
    return { applied: false, reason: 'below_tier' };
  }

  const existing = await BonusTreeReward.findOne({
    where: { reward_key: context.rewardKey },
    transaction,
    lock: transaction ? transaction.LOCK.UPDATE : undefined,
  });
  if (existing) return { applied: false, reason: 'already_applied', reward: existing };

  let grantedTrees = 0;
  let inventoryFallbackPoints = 0;
  const grantedProductIds = [];
  for (const allocation of calculated.allocations) {
    if (allocation.gift_qty <= 0 || !allocation.source_product_id) continue;
    const products = await Product.findAll({
      where: {
        parent_product_id: allocation.source_product_id,
        inventory_status: PRODUCT_INVENTORY_STATUS.AVAILABLE,
        is_active: true,
      },
      order: [['id', 'ASC']],
      limit: allocation.gift_qty,
      transaction,
      lock: transaction ? transaction.LOCK.UPDATE : undefined,
    });
    const missing = Math.max(0, allocation.gift_qty - products.length);
    inventoryFallbackPoints += Math.round(missing * allocation.unit_paid);
    for (const product of products) {
      await product.update({
        user_id: context.anchorOrder.user_id,
        inventory_status: PRODUCT_INVENTORY_STATUS.SOLD,
        reserved_order_id: context.anchorOrder.id,
        reserved_at: new Date(),
        sold_at: new Date(),
      }, { transaction });
      const giftOrderItem = await OrderItem.create({
        order_id: context.anchorOrder.id,
        product_id: product.id,
        source_product_id: allocation.source_product_id,
        quantity: 1,
        unit_price: 0,
        total_price: 0,
        care_fee: 0,
        insurance_fee: 0,
        vat_amount: 0,
        plant_vat: 0,
        care_vat: 0,
        insurance_vat: 0,
        is_gift: true,
      }, { transaction });
      const serviceStart = new Date();
      const serviceEnd = new Date(serviceStart);
      serviceEnd.setFullYear(serviceEnd.getFullYear() + 1);
      await ProductService.bulkCreate([
        {
          product_id: product.id,
          user_id: context.anchorOrder.user_id,
          order_id: context.anchorOrder.id,
          order_item_id: giftOrderItem.id,
          service_type: 'care',
          start_date: serviceStart,
          end_date: serviceEnd,
          years_paid: 1,
          amount_paid: 0,
          status: 'active',
        },
        {
          product_id: product.id,
          user_id: context.anchorOrder.user_id,
          order_id: context.anchorOrder.id,
          order_item_id: giftOrderItem.id,
          service_type: 'insurance',
          start_date: serviceStart,
          end_date: serviceEnd,
          years_paid: 1,
          amount_paid: 0,
          status: 'active',
        },
      ], { transaction });
      grantedTrees += 1;
      grantedProductIds.push(product.id);
    }
    await syncParentStock(allocation.source_product_id, transaction);
  }

  const pointsRefund = calculated.points_refund + inventoryFallbackPoints;
  if (pointsRefund > 0) {
    const [wallet] = await Wallet.findOrCreate({
      where: { user_id: context.anchorOrder.user_id },
      defaults: { user_id: context.anchorOrder.user_id, type: 'user', balance: 0 },
      transaction,
    });
    if (transaction) {
      await Wallet.findByPk(wallet.id, { transaction, lock: transaction.LOCK.UPDATE });
    }
    await wallet.increment('balance', { by: pointsRefund, transaction });
    await wallet.reload({ transaction });
    await Transaction.create({
      wallet_id: wallet.id,
      user_id: context.anchorOrder.user_id,
      type: 'refund',
      fluctuation_type: 'increase',
      amount: pointsRefund,
      balance_after: wallet.balance,
      status: 'completed',
      note: `Hoàn điểm phần lẻ khuyến mãi tặng cây (${context.rewardKey})`,
      note_en: `Bonus-tree fractional refund (${context.rewardKey})`,
    }, { transaction });
  }

  const reward = await BonusTreeReward.create({
    reward_key: context.rewardKey,
    order_id: context.anchorOrder.id,
    user_id: context.anchorOrder.user_id,
    tier_percent: calculated.tier_percent,
    bought_trees: calculated.bought_trees,
    gift_trees: grantedTrees,
    points_refund: pointsRefund,
    status: grantedTrees === calculated.gift_trees ? 'granted' : 'partial',
    metadata: {
      requested_gift_trees: calculated.gift_trees,
      inventory_fallback_points: inventoryFallbackPoints,
      product_ids: grantedProductIds,
      order_ids: context.orders.map((item) => item.id),
    },
  }, { transaction });
  return { applied: true, reward };
};

export default {
  getBonusTreePromoConfig,
  calculateBonusTreeReward,
  applyBonusTreeRewardForPaidOrder,
};
