import { Op } from 'sequelize';
import {
  Banking,
  BuyOrder,
  Product,
  SellOrder,
  SellOrderPaymentMethod,
  Trading,
  User,
  Wallet,
} from '../models/index.js';
import TradingFloor from '../helpers/tradingFloor.js';
import { getTradingHoldMinutes, normalizeTradingDurationDays } from '../helpers/tradingHold.js';
import { sequelize } from '../config/database.js';
import TradingMatchEngine from '../services/TradingMatchEngine.js';
import { getActivePlantTypes, normalizePlantType } from '../helpers/plantTypes.js';
import { validateTaxTerms } from '../helpers/taxTerms.js';
import { nowVn } from '../helpers/vnTime.js';
import { ageClassListedPrice, lowestAskForAge } from '../services/TradingPriceService.js';
import { isPriceBandEnabled, PRICE_BAND } from '../helpers/priceBand.js';

const ACTIVE_BUY_ORDER_STATUSES = ['active', 'partially_matched'];
const BUY_ORDER_STATUSES = ['active', 'partially_matched', 'matched', 'completed', 'cancelled'];
const BUY_ORDER_PAYMENT_METHODS = ['point', 'banking'];
const BUY_ORDER_NOT_EXPIRED_SQL = 'DATE_ADD(`BuyOrder`.`created_at`, INTERVAL `BuyOrder`.`trading_time` MINUTE) >= NOW()';
const BUY_ORDER_EXPIRED_UPDATE_SQL = 'DATE_ADD(`created_at`, INTERVAL `trading_time` MINUTE) < NOW()';

const parsePositiveInt = (value, fallback = null) => {
  const parsed = Number.parseInt(value, 10);
  return Number.isNaN(parsed) || parsed <= 0 ? fallback : parsed;
};

const parsePositiveParamId = (value) => {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
};

const parseMoney = (value) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? Math.round(parsed) : null;
};

const parsePagination = (query, defaultLimit = 10) => {
  const page = parsePositiveInt(query.page, 1);
  const limit = Math.min(parsePositiveInt(query.limit, defaultLimit), 100);
  return { page, limit, offset: (page - 1) * limit };
};

const applyBuyOrderStatusFilter = (where, status) => {
  if (!status || status === 'all') return { valid: true };
  if (!BUY_ORDER_STATUSES.includes(status)) return { valid: false };
  where.status = status;
  return { valid: true };
};

const appendActiveBuyOrderExpiryFilter = (where) => ({
  ...where,
  [Op.and]: [
    ...(Array.isArray(where[Op.and]) ? where[Op.and] : []),
    sequelize.literal(BUY_ORDER_NOT_EXPIRED_SQL),
  ],
});

const expireOverdueBuyOrders = async () => {
  await BuyOrder.update(
    { status: 'cancelled', updated_at: new Date() },
    {
      where: {
        status: { [Op.in]: ACTIVE_BUY_ORDER_STATUSES },
        remaining_quantity: { [Op.gt]: 0 },
        [Op.and]: [sequelize.literal(BUY_ORDER_EXPIRED_UPDATE_SQL)],
      },
    },
  );
};

const productAvailabilityWhere = {
  is_active: true,
  is_locked: false,
  is_disputed: false,
  cell_id: { [Op.not]: null },
  [Op.and]: [
    {
      [Op.or]: [
        { inventory_status: null },
        { inventory_status: { [Op.notIn]: ['sold', 'reserved', 'harvested'] } },
      ],
    },
    {
      [Op.or]: [
        { status: null },
        { status: { [Op.ne]: 'harvested' } },
      ],
    },
  ],
};

const serializeBuyOrder = (buyOrder, extra = {}) => ({
  ...(typeof buyOrder?.toJSON === 'function' ? buyOrder.toJSON() : buyOrder),
  ...extra,
});

const doesProductMatchBuyOrder = (product, buyOrder) => {
  if (!product || !buyOrder) return false;
  if (buyOrder.age !== null && buyOrder.age !== undefined && Number(product.age) !== Number(buyOrder.age)) return false;
  if (buyOrder.plant_status && String(product.status || '') !== String(buyOrder.plant_status)) return false;
  return true;
};

const getMatchingProductsForSeller = async (sellerId, buyOrder) => {
  const where = {
    ...productAvailabilityWhere,
    user_id: sellerId,
  };

  if (buyOrder?.age !== null && buyOrder?.age !== undefined) where.age = buyOrder.age;
  if (buyOrder?.plant_status) where.status = buyOrder.plant_status;

  return Product.findAll({
    where,
    attributes: ['id', 'code', 'name', 'slug', 'price', 'age', 'status', 'images', 'cell_id', 'bed_id', 'garden_id'],
    order: [['created_at', 'DESC']],
    limit: 20,
  });
};

const reserveBuyOrderSlot = async (buyOrderId, paymentMethod) => {
  const transaction = await sequelize.transaction();
  try {
    const buyOrder = await BuyOrder.findOne({
      where: appendActiveBuyOrderExpiryFilter({
        id: buyOrderId,
        status: { [Op.in]: ACTIVE_BUY_ORDER_STATUSES },
        remaining_quantity: { [Op.gt]: 0 },
      }),
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    if (!buyOrder) {
      await transaction.rollback();
      return { success: false, message: 'Lệnh mua không tồn tại hoặc đã hết hiệu lực' };
    }

    const remaining = Math.max(0, Number(buyOrder.remaining_quantity || 0) - 1);
    const status = remaining > 0
      ? 'partially_matched'
      : paymentMethod === 'point'
        ? 'completed'
        : 'matched';

    await buyOrder.update({
      remaining_quantity: remaining,
      status,
      updated_at: new Date(),
    }, { transaction });

    await transaction.commit();
    return { success: true, data: buyOrder };
  } catch (error) {
    if (!transaction.finished) await transaction.rollback();
    throw error;
  }
};

const releaseBuyOrderSlot = async (buyOrderId) => {
  const transaction = await sequelize.transaction();
  try {
    const buyOrder = await BuyOrder.findByPk(buyOrderId, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    if (!buyOrder || buyOrder.status === 'cancelled') {
      await transaction.commit();
      return;
    }

    const quantity = Number(buyOrder.quantity || 0);
    const restoredRemaining = Math.min(quantity, Number(buyOrder.remaining_quantity || 0) + 1);
    const status = restoredRemaining >= quantity ? 'active' : 'partially_matched';

    await buyOrder.update({
      remaining_quantity: restoredRemaining,
      status,
      updated_at: new Date(),
    }, { transaction });

    await transaction.commit();
  } catch (error) {
    if (!transaction.finished) await transaction.rollback();
    throw error;
  }
};

export const createBuyRequest = async (req, res) => {
  try {
    const userId = req.user.id;

    const price = parseMoney(req.body.price);
    const quantity = parsePositiveInt(req.body.quantity, 1);
    const tradingTime = parsePositiveInt(req.body.trading_time, 30);
    const paymentMethod = req.body.payment_method === 'banking' ? 'banking' : 'point';
    const matchMode = req.body.match_mode === 'manual' ? 'manual' : 'auto';
    const plantType = normalizePlantType(req.body.plant_type);
    if (plantType.error) return res.status(400).json({ success: false, message: plantType.error });
    const age = req.body.age === undefined || req.body.age === null || req.body.age === ''
      ? null
      : parsePositiveInt(req.body.age);
    const plantStatus = req.body.plant_status ? String(req.body.plant_status).trim() : null;
    const pctAdjust = req.body.pct_adjust === undefined || req.body.pct_adjust === null || req.body.pct_adjust === ''
      ? null
      : Number(req.body.pct_adjust);

    if (!price) return res.status(400).json({ success: false, message: 'Giá mua phải lớn hơn 0' });
    if (!quantity) return res.status(400).json({ success: false, message: 'Số lượng mua phải lớn hơn 0' });
    if (!tradingTime) return res.status(400).json({ success: false, message: 'Thời gian giao dịch phải lớn hơn 0' });
    if (!age || age < 1 || age > 5) {
      return res.status(400).json({ success: false, message: 'Vui lòng chọn tuổi cây muốn mua (1–5 tuổi)' });
    }
    if (pctAdjust !== null && !Number.isFinite(pctAdjust)) return res.status(400).json({ success: false, message: 'pct_adjust không hợp lệ' });
    if (pctAdjust !== null && (pctAdjust < -10 || pctAdjust > 10)) return res.status(400).json({ success: false, message: 'Biên độ giá chỉ trong khoảng ±10% so giá niêm yết' });

    const durationDays = normalizeTradingDurationDays(req.body.duration_days);
    const holdMinutes = await getTradingHoldMinutes(durationDays);
    const buyOrder = await BuyOrder.create({
      user_id: userId,
      plant_type: plantType.code,
      match_mode: matchMode,
      age,
      plant_status: plantStatus,
      price,
      pct_adjust: pctAdjust,
      quantity,
      remaining_quantity: quantity,
      trading_time: holdMinutes,
      duration_days: durationDays,
      payment_method: paymentMethod,
      note: req.body.note || null,
      status: 'active',
      created_at: new Date(),
      updated_at: new Date(),
    });

    const created = await BuyOrder.findByPk(buyOrder.id, {
      include: [{ model: User, attributes: ['id', 'full_name', 'email', 'phone'] }],
    });

    if (age != null && matchMode === 'auto') {
      try { await TradingMatchEngine.matchByAge(age); } catch (e) { console.error('automatch after buy error:', e.message); }
    }

    return res.status(201).json({
      success: true,
      message: 'Tạo lệnh mua thành công',
      data: created,
    });
  } catch (error) {
    console.error('Create buy request error:', error);
    return res.status(500).json({ success: false, message: 'Lỗi server khi tạo lệnh mua' });
  }
};

export const getPlantTypes = async (req, res) => {
  return res.json({ success: true, data: getActivePlantTypes() });
};

export const getMarketBuyRequests = async (req, res) => {
  try {
    await expireOverdueBuyOrders();
    const { age, payment_method } = req.query;
    const { page, limit, offset } = parsePagination(req.query, 10);
    let where = {
      status: { [Op.in]: ACTIVE_BUY_ORDER_STATUSES },
      remaining_quantity: { [Op.gt]: 0 },
      user_id: { [Op.ne]: req.user.id },
    };

    if (age) {
      const parsedAge = parsePositiveInt(age);
      if (!parsedAge) return res.status(400).json({ success: false, message: 'Tuổi cây không hợp lệ' });
      where.age = parsedAge;
    }
    if (payment_method) {
      if (!BUY_ORDER_PAYMENT_METHODS.includes(payment_method)) {
        return res.status(400).json({ success: false, message: 'Phương thức thanh toán không hợp lệ' });
      }
      where.payment_method = payment_method;
    }
    where = appendActiveBuyOrderExpiryFilter(where);

    const { count, rows } = await BuyOrder.findAndCountAll({
      where,
      include: [{ model: User, attributes: ['id', 'full_name'] }],
      order: [['created_at', 'DESC']],
      limit,
      offset,
    });

    return res.json({
      success: true,
      data: rows,
      pagination: {
        currentPage: parsePositiveInt(page, 1),
        totalPages: Math.ceil(count / limit),
        totalItems: count,
        itemsPerPage: limit,
      },
    });
  } catch (error) {
    console.error('Get market buy requests error:', error);
    return res.status(500).json({ success: false, message: 'Lỗi server khi lấy danh sách lệnh mua' });
  }
};

export const getMyBuyRequests = async (req, res) => {
  try {
    await expireOverdueBuyOrders();
    const { status } = req.query;
    const { page, limit, offset } = parsePagination(req.query, 10);
    const where = { user_id: req.user.id };
    const statusFilter = applyBuyOrderStatusFilter(where, status);
    if (!statusFilter.valid) {
      return res.status(400).json({ success: false, message: 'Trạng thái lệnh mua không hợp lệ' });
    }

    const { count, rows } = await BuyOrder.findAndCountAll({
      where,
      order: [['created_at', 'DESC']],
      limit,
      offset,
      include: [
        {
          model: Trading,
          include: [{ model: SellOrder, include: [{ model: Product }] }],
        },
      ],
    });

    return res.json({
      success: true,
      data: rows,
      pagination: {
        currentPage: parsePositiveInt(page, 1),
        totalPages: Math.ceil(count / limit),
        totalItems: count,
        itemsPerPage: limit,
      },
    });
  } catch (error) {
    console.error('Get my buy requests error:', error);
    return res.status(500).json({ success: false, message: 'Lỗi server khi lấy lệnh mua của bạn' });
  }
};

export const getSellerMatchedBuyRequests = async (req, res) => {
  try {
    await expireOverdueBuyOrders();
    const { page, limit, offset } = parsePagination(req.query, 10);
    const { count, rows } = await BuyOrder.findAndCountAll({
      where: appendActiveBuyOrderExpiryFilter({
        status: { [Op.in]: ACTIVE_BUY_ORDER_STATUSES },
        remaining_quantity: { [Op.gt]: 0 },
        user_id: { [Op.ne]: req.user.id },
      }),
      include: [{ model: User, attributes: ['id', 'full_name'] }],
      order: [['created_at', 'DESC']],
      limit,
      offset,
    });

    const enriched = [];
    for (const buyOrder of rows) {
      const matchingProducts = await getMatchingProductsForSeller(req.user.id, buyOrder);
      if (matchingProducts.length > 0) {
        enriched.push(serializeBuyOrder(buyOrder, {
          matching_products_count: matchingProducts.length,
          matching_products: matchingProducts,
        }));
      }
    }

    return res.json({
      success: true,
      data: enriched,
      pagination: {
        currentPage: parsePositiveInt(page, 1),
        totalPages: Math.ceil(count / limit),
        totalItems: count,
        itemsPerPage: limit,
      },
    });
  } catch (error) {
    console.error('Get seller matched buy requests error:', error);
    return res.status(500).json({ success: false, message: 'Lỗi server khi lấy lệnh mua phù hợp' });
  }
};

export const marketSell = async (req, res) => {
  try {
    const userId = req.user.id;
    const check = await TradingFloor.checkTradingPossibility(userId);
    if (!check.success) return res.status(400).json(check);

    const productId = parsePositiveInt(req.body.product_id);
    if (!productId) return res.status(400).json({ success: false, message: 'Vui lòng chọn cây để bán ngay' });

    const product = await Product.findOne({ where: { ...productAvailabilityWhere, id: productId, user_id: userId } });
    if (!product) {
      return res.status(400).json({ success: false, message: 'Cây không hợp lệ để bán (không thuộc bạn / đang khóa / tranh chấp / chưa có ô)' });
    }

    const buyOrders = await BuyOrder.findAll({
      where: {
        status: { [Op.in]: ['active', 'partially_matched'] },
        payment_method: 'banking',
        user_id: { [Op.ne]: userId },
        remaining_quantity: { [Op.gt]: 0 },
        [Op.and]: [sequelize.literal(BUY_ORDER_NOT_EXPIRED_SQL)],
      },
      order: [['price', 'DESC'], ['id', 'ASC']],
    });
    const best = buyOrders.find((bo) => doesProductMatchBuyOrder(product, bo));
    if (!best) {
      return res.status(404).json({ success: false, message: 'Không có lệnh mua phù hợp (cùng tuổi, chuyển khoản) để bán ngay' });
    }
    req.params = { ...(req.params || {}), id: String(best.id) };
    return acceptBuyRequest(req, res);
  } catch (error) {
    console.error('marketSell error:', error);
    return res.status(500).json({ success: false, message: 'Lỗi máy chủ khi bán ngay' });
  }
};

export const acceptBuyRequest = async (req, res) => {
  let sellOrder = null;
  let trading = null;
  let product = null;
  let reservedBuyOrderId = null;
  let paymentSucceeded = false;

  try {
    await expireOverdueBuyOrders();
    const userId = req.user.id;
    const taxTerms = await validateTaxTerms(req.body);
    if (taxTerms.error) {
      return res.status(400).json({ success: false, message: taxTerms.error });
    }
    const buyOrderId = parsePositiveParamId(req.params.id);
    if (!buyOrderId) {
      return res.status(400).json({ success: false, message: 'ID lệnh mua không hợp lệ' });
    }

    const tradingCheck = await TradingFloor.checkTradingPossibility(userId);
    if (!tradingCheck.success) return res.status(400).json(tradingCheck);

    const buyOrder = await BuyOrder.findOne({
      where: appendActiveBuyOrderExpiryFilter({
        id: buyOrderId,
        status: { [Op.in]: ACTIVE_BUY_ORDER_STATUSES },
        remaining_quantity: { [Op.gt]: 0 },
      }),
      include: [{ model: User, attributes: ['id', 'full_name'] }],
    });

    if (!buyOrder) return res.status(404).json({ success: false, message: 'Lệnh mua không tồn tại hoặc đã hết hiệu lực' });
    if (Number(buyOrder.user_id) === Number(userId)) {
      return res.status(400).json({ success: false, message: 'Không thể tự bán vào lệnh mua của chính mình' });
    }

    const productId = parsePositiveInt(req.body.product_id);
    if (!productId) return res.status(400).json({ success: false, message: 'Vui lòng chọn cây để bán' });

    product = await Product.findOne({
      where: { ...productAvailabilityWhere, id: productId, user_id: userId },
    });
    if (!product) return res.status(400).json({ success: false, message: 'Cây không tồn tại, không thuộc bạn, chưa có ô hoặc đang bị khóa' });
    if (!doesProductMatchBuyOrder(product, buyOrder)) {
      return res.status(400).json({ success: false, message: 'Cây không khớp điều kiện của lệnh mua' });
    }

    let bankingId = null;
    if (buyOrder.payment_method === 'banking') {
      bankingId = parsePositiveInt(req.body.banking_id);
      if (!bankingId) return res.status(400).json({ success: false, message: 'Vui lòng chọn tài khoản ngân hàng nhận tiền' });
      const banking = await Banking.findOne({ where: { id: bankingId, user_id: userId } });
      if (!banking) return res.status(400).json({ success: false, message: 'Thông tin ngân hàng không thuộc về bạn' });
    }

    const buyer = await User.findByPk(buyOrder.user_id, {
      include: [{ model: Wallet, as: 'wallet' }],
    });
    if (!buyer) return res.status(404).json({ success: false, message: 'Không tìm thấy người tạo lệnh mua' });

    const reservation = await reserveBuyOrderSlot(buyOrder.id, buyOrder.payment_method);
    if (!reservation.success) return res.status(409).json(reservation);
    reservedBuyOrderId = buyOrder.id;
    const matchedAt = nowVn();

    sellOrder = await SellOrder.create({
      price: buyOrder.price,
      quantity: 1,
      remaining_quantity: 1,
      trading_time: buyOrder.trading_time,
      status: 'active',
      user_id: userId,
      product_id: product.id,
      created_at: new Date(),
      updated_at: new Date(),
    });

    await SellOrderPaymentMethod.create({
      sell_order_id: sellOrder.id,
      payment_method: buyOrder.payment_method,
      banking_id: buyOrder.payment_method === 'banking' ? bankingId : null,
    });

    await product.update({ is_locked: true, updated_at: new Date() });

    trading = await Trading.create({
      trading_quantity: 1,
      status: 'trading',
      buy_order_id: buyOrder.id,
      sell_order_id: sellOrder.id,
      user_id: buyer.id,
      matched_price: buyOrder.price,
      matched_at: matchedAt,
      tax_terms_accepted_at: taxTerms.acceptedAt ? matchedAt : null,
      settle_method: buyOrder.payment_method,
      match_type: 'manual',
      transfer_date: matchedAt,
    });

    let paymentResult;
    if (buyOrder.payment_method === 'point') {
      if (!buyer.wallet) {
        paymentResult = { success: false, message: 'Người mua chưa có ví để thanh toán bằng điểm' };
      } else {
        paymentResult = await TradingFloor.payBuyOrderByPoint(buyer.wallet, sellOrder, trading);
      }
    } else {
      paymentResult = await TradingFloor.payBuyOrderByBanking(sellOrder, trading);
    }

    if (!paymentResult.success) {
      await product.update({ is_locked: false, updated_at: new Date() });
      await releaseBuyOrderSlot(reservedBuyOrderId);
      reservedBuyOrderId = null;
      if (trading) await trading.destroy();
      if (sellOrder) {
        await SellOrderPaymentMethod.destroy({ where: { sell_order_id: sellOrder.id } });
        await sellOrder.destroy();
      }
      return res.status(400).json(paymentResult);
    }
    reservedBuyOrderId = null;
    paymentSucceeded = true;

    return res.status(201).json({
      success: true,
      message: buyOrder.payment_method === 'point'
        ? 'Đã bán cây vào lệnh mua và thanh toán bằng điểm thành công'
        : 'Đã chấp nhận lệnh mua, chờ người mua chuyển khoản',
      data: {
        buy_order: await BuyOrder.findByPk(buyOrder.id),
        sell_order: await SellOrder.findByPk(sellOrder.id, { include: [{ model: SellOrderPaymentMethod }, { model: Product }] }),
        trading: await Trading.findByPk(trading.id, { include: [{ model: SellOrder, include: [{ model: Product }] }] }),
        payment: paymentResult,
      },
    });
  } catch (error) {
    console.error('Accept buy request error:', error);
    if (paymentSucceeded) {
      return res.status(201).json({
        success: true,
        message: 'Giao dịch đã được xử lý thành công nhưng không tải được dữ liệu phản hồi đầy đủ',
      });
    }

    try {
      if (product) await product.update({ is_locked: false, updated_at: new Date() });
      if (reservedBuyOrderId) await releaseBuyOrderSlot(reservedBuyOrderId);
      if (trading) await trading.destroy();
      if (sellOrder) {
        await SellOrderPaymentMethod.destroy({ where: { sell_order_id: sellOrder.id } });
        await sellOrder.destroy();
      }
    } catch (cleanupError) {
      console.error('Accept buy request cleanup error:', cleanupError);
    }
    return res.status(500).json({ success: false, message: 'Lỗi server khi chấp nhận lệnh mua' });
  }
};

export const cancelBuyRequest = async (req, res) => {
  try {
    const buyOrderId = parsePositiveParamId(req.params.id);
    if (!buyOrderId) {
      return res.status(400).json({ success: false, message: 'ID lệnh mua không hợp lệ' });
    }

    const buyOrder = await BuyOrder.findOne({ where: { id: buyOrderId, user_id: req.user.id } });
    if (!buyOrder) return res.status(404).json({ success: false, message: 'Không tìm thấy lệnh mua' });
    if (!ACTIVE_BUY_ORDER_STATUSES.includes(buyOrder.status)) {
      return res.status(400).json({ success: false, message: 'Lệnh mua không thể hủy ở trạng thái hiện tại' });
    }

    await buyOrder.update({ status: 'cancelled', updated_at: new Date() });
    return res.json({ success: true, message: 'Đã hủy lệnh mua', data: buyOrder });
  } catch (error) {
    console.error('Cancel buy request error:', error);
    return res.status(500).json({ success: false, message: 'Lỗi server khi hủy lệnh mua' });
  }
};

export const getAgeClassPriceInfo = async (req, res) => {
  try {
    const age = parsePositiveInt(req.query.age);
    if (!age) return res.status(400).json({ success: false, message: 'Tuổi cây không hợp lệ' });
    const info = await ageClassListedPrice(age);
    if (!info) return res.status(404).json({ success: false, message: `Chưa có giá niêm yết cho cây ${age} tuổi` });
    const [lowestAsk, bandOn] = await Promise.all([lowestAskForAge(age), isPriceBandEnabled()]);
    return res.json({
      success: true,
      data: {
        ...info,
        price_band_enabled: bandOn,
        band_pct: Math.round(PRICE_BAND * 100),
        min_price: Math.round(info.listed_price * (1 - PRICE_BAND)),
        max_price: Math.round(info.listed_price * (1 + PRICE_BAND)),
        lowest_ask: lowestAsk,
      },
    });
  } catch (e) {
    console.error('getAgeClassPriceInfo error:', e.message);
    return res.status(500).json({ success: false, message: 'Lỗi server khi lấy giá theo tuổi' });
  }
};
