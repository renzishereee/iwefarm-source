import { Op } from 'sequelize';
import { sequelize } from '../config/database.js';
import { SellOrder, BuyOrder, Product, Trading, SellOrderPaymentMethod, Setting } from '../models/index.js';
import { getDynamicPriceByMonthAge } from './ProductFeeCalculator.js';
import Common from '../helpers/Common.js';
import { getPaymentWindowMinutes } from '../helpers/tradingWindows.js';
import { settlePointTrade } from './TradingPointSettlement.js';
import { nowVn } from '../helpers/vnTime.js';
import { NotificationService } from './NotificationService.js';
import { sendAndPersistToUser } from '../helpers/notificationHelper.js';

const NOT_EXPIRED_SQL = 'DATE_ADD(`BuyOrder`.`created_at`, INTERVAL `BuyOrder`.`trading_time` MINUTE) >= NOW()';
const POINT_ALERT_COOLDOWN_HOURS = 12;

const fmt = (n) => new Intl.NumberFormat('vi-VN').format(Math.round(Number(n) || 0));

const notify = async (userId, title, body, details = [], extra = null) => {
  try {
    const template = NotificationService.createNotificationTemplate('OTHER', {
      title,
      body,
      type: 'TRADING_AUTOMATCH',
      details: details.filter((d) => d && d.value),
    });
    if (template && extra) template.data = { ...(template.data || {}), ...extra };
    if (template) await sendAndPersistToUser(userId, template);
  } catch (e) {
    console.error('[tradingMatch] notify error:', e.message);
  }
};

export const TradingMatchEngine = {
  async isEnabled(transaction = null) {
    try {
      const s = await Setting.findOne({ where: { key: 'trading_automatch_enabled' }, transaction });
      return String(s?.value || '').toLowerCase().trim() === 'true';
    } catch {
      return false;
    }
  },

  async methodEnabled(method, transaction = null) {
    try {
      const s = await Setting.findOne({ where: { key: `trading_automatch_${method}` }, transaction });
      if (!s || s.value === null || String(s.value).trim() === '') return true;
      return String(s.value).toLowerCase().trim() === 'true';
    } catch {
      return true;
    }
  },

  async ageClassPrice(age) {
    const a = Number(age);
    if (!a || a < 1) return 0;
    const dp = await getDynamicPriceByMonthAge(a * 12);
    return Number(dp?.basePrice) || 0;
  },

  limitOf(order) {
    return Number(order.price) || 0;
  },

  async matchByAgeAndMethod(age, method, opts = {}) {
    const basePrice = opts.basePrice ?? (await this.ageClassPrice(age));
    if (!(basePrice > 0)) return { matched: 0, skipped: 'no_price', trades: [], events: [] };

    const paymentWindow = method === 'banking' ? await getPaymentWindowMinutes() : 0;
    const t = opts.transaction || (await sequelize.transaction());
    const ownTx = !opts.transaction;
    const trades = [];
    const events = [];
    try {
      const sells = await SellOrder.findAll({
        where: { status: 'active', remaining_quantity: { [Op.gt]: 0 } },
        include: [
          { model: Product, required: true, where: { age, is_disputed: false, is_locked: true } },
          { model: SellOrderPaymentMethod, required: true, where: { payment_method: method } },
        ],
        lock: { level: t.LOCK.UPDATE, of: SellOrder },
        transaction: t,
      });
      const buys = await BuyOrder.findAll({
        where: {
          status: { [Op.in]: ['active', 'partially_matched'] },
          remaining_quantity: { [Op.gt]: 0 },
          payment_method: method,
          age,
          [Op.and]: [sequelize.literal(NOT_EXPIRED_SQL)],
        },
        lock: t.LOCK.UPDATE,
        transaction: t,
      });

      const sellList = sells
        .map((o) => ({ o, limit: this.limitOf(o, basePrice) }))
        .sort((a, b) => a.limit - b.limit || new Date(a.o.created_at) - new Date(b.o.created_at));
      const buyList = buys
        .map((o) => ({ o, limit: this.limitOf(o, basePrice) }))
        .sort((a, b) => b.limit - a.limit || new Date(a.o.created_at) - new Date(b.o.created_at));

      for (const buy of buyList) {
        if (buy.o.remaining_quantity <= 0) continue;
        for (const sell of sellList) {
          if (buy.o.remaining_quantity <= 0) break;
          if (sell.o.remaining_quantity <= 0) continue;
          if (Number(sell.o.user_id) === Number(buy.o.user_id)) continue;
          if (buy.limit < sell.limit) continue;

          if (String(buy.o.match_mode) === 'manual') {
            events.push({
              kind: 'manual_candidate',
              buyOrderId: buy.o.id,
              userId: Number(buy.o.user_id),
              price: sell.limit,
              age,
            });
            break;
          }

          const matchPrice = new Date(sell.o.created_at) <= new Date(buy.o.created_at) ? sell.limit : buy.limit;

          if (method === 'point') {
            const settled = await settlePointTrade({
              sellOrder: sell.o,
              buyOrder: buy.o,
              buyerId: buy.o.user_id,
              price: matchPrice,
              transaction: t,
              matchType: 'auto',
            });
            if (!settled.ok) {
              if (settled.reason === 'insufficient_points') {
                events.push({
                  kind: 'insufficient_points',
                  buyOrderId: buy.o.id,
                  userId: Number(buy.o.user_id),
                  need: matchPrice,
                  shortfall: settled.shortfall,
                });
                break;
              }
              continue;
            }
            const productName = settled.product?.code || settled.product?.name || `#${settled.product?.id}`;
            trades.push({
              trading_id: settled.trading.id, sell_order_id: sell.o.id, buy_order_id: buy.o.id,
              price: matchPrice, qty: 1, method: 'point', settled: true,
            });
            events.push({
              kind: 'point_settled', buyerId: settled.buyerId, sellerId: settled.sellerId,
              price: matchPrice, productName, tradingId: settled.trading.id,
              productId: settled.product?.id || null, productSlug: settled.product?.slug || null,
            });
            continue;
          }

          const qty = Math.min(Number(buy.o.remaining_quantity), Number(sell.o.remaining_quantity));
          const now = nowVn();
          const deadline = new Date(now.getTime() + paymentWindow * 60000);

          const trading = await Trading.create({
            trading_quantity: qty,
            status: 'trading',
            buy_order_id: buy.o.id,
            matched_price: matchPrice,
            matched_at: now,
            created_at: now,
            payment_deadline: deadline,
            transfer_date: now,
            settle_method: 'banking',
            match_type: 'auto',
            transfer_content: Common.generateRandomNumberString(20),
          }, { transaction: t });
          await trading.setSellOrder(sell.o.id, { transaction: t });
          await trading.setUser(buy.o.user_id, { transaction: t });

          sell.o.remaining_quantity -= qty;
          sell.o.price = matchPrice;
          sell.o.status = sell.o.remaining_quantity > 0 ? 'active' : 'banking_transfering';
          await sell.o.save({ transaction: t });

          buy.o.remaining_quantity -= qty;
          buy.o.status = buy.o.remaining_quantity > 0 ? 'partially_matched' : 'matched';
          await buy.o.save({ transaction: t });

          trades.push({ trading_id: trading.id, sell_order_id: sell.o.id, buy_order_id: buy.o.id, price: matchPrice, qty, method: 'banking' });
          events.push({
            kind: 'banking_matched', buyerId: Number(buy.o.user_id), sellerId: Number(sell.o.user_id),
            price: matchPrice, tradingId: trading.id, minutes: paymentWindow,
          });
        }
      }

      if (ownTx) await t.commit();
      return { matched: trades.length, trades, events };
    } catch (e) {
      if (ownTx && t && !t.finished) { try { await t.rollback(); } catch (_) {} }
      console.error(`TradingMatchEngine.matchByAgeAndMethod(${age}, ${method}) error:`, e.message);
      return { matched: 0, error: e.message, trades: [], events: [] };
    }
  },

  async dispatchEvents(events = []) {
    for (const ev of events) {
      try {
        if (ev.kind === 'point_settled') {
          await notify(
            ev.buyerId,
            '✅ Đã khớp và hoàn tất bằng điểm',
            `Bạn đã mua cây ${ev.productName} với giá ${fmt(ev.price)} điểm. Cây đã thuộc quyền sở hữu của bạn.`,
            [{ label: 'Giá khớp', value: `${fmt(ev.price)} đ` }, { label: 'Mã giao dịch', value: `#${ev.tradingId}` }],
            { subtype: 'TRADING_POINT_SETTLED', product_id: ev.productId, product_slug: ev.productSlug, product_name: ev.productName, trading_id: ev.tradingId },
          );
          await notify(
            ev.sellerId,
            '✅ Cây của bạn đã bán tự động',
            `Cây ${ev.productName} đã khớp ở giá ${fmt(ev.price)} và số điểm tương ứng đã được cộng vào ví của bạn.`,
            [{ label: 'Giá khớp', value: `${fmt(ev.price)} đ` }, { label: 'Mã giao dịch', value: `#${ev.tradingId}` }],
            { subtype: 'TRADING_POINT_SOLD', trading_id: ev.tradingId },
          );
        } else if (ev.kind === 'banking_matched') {
          await notify(
            ev.buyerId,
            '🤝 Tin mua của bạn đã khớp',
            `Đã khớp ở giá ${fmt(ev.price)}. Vui lòng chuyển khoản và tải biên lai trong ${ev.minutes} phút, nếu không giao dịch sẽ tự hủy.`,
            [{ label: 'Giá khớp', value: `${fmt(ev.price)} đ` }, { label: 'Mã giao dịch', value: `#${ev.tradingId}` }],
            { subtype: 'TRADING_MATCH', trading_id: ev.tradingId },
          );
          await notify(
            ev.sellerId,
            '👀 Cây của bạn đã có người mua',
            `Hệ thống đã khớp cây của bạn ở giá ${fmt(ev.price)}. Chờ người mua chuyển khoản, sau đó bạn xác nhận đã nhận tiền.`,
            [{ label: 'Giá khớp', value: `${fmt(ev.price)} đ` }, { label: 'Mã giao dịch', value: `#${ev.tradingId}` }],
            { subtype: 'TRADING_MATCH', trading_id: ev.tradingId },
          );
        } else if (ev.kind === 'manual_candidate') {
          const [updated] = await BuyOrder.update(
            { match_alert_at: nowVn() },
            {
              where: {
                id: ev.buyOrderId,
                [Op.or]: [
                  { match_alert_at: null },
                  { match_alert_at: { [Op.lt]: new Date(Date.now() + 7 * 3600000 - POINT_ALERT_COOLDOWN_HOURS * 3600000) } },
                ],
              },
            },
          );
          if (updated) {
            await notify(
              ev.userId,
              '🌱 Có cây phù hợp tin mua của bạn',
              `Đang có cây ${ev.age} tuổi bán ở giá ${fmt(ev.price)}. Tin mua của bạn đặt ở chế độ TỰ DUYỆT nên hệ thống không tự mua — vui lòng mở Mua bán cây để xem và quyết định.`,
              [{ label: 'Giá đang bán', value: `${fmt(ev.price)} đ` }, { label: 'Tin mua', value: `#${ev.buyOrderId}` }],
              { subtype: 'TRADING_MATCH_ALERT', buy_order_id: ev.buyOrderId },
            );
          }
        } else if (ev.kind === 'insufficient_points') {
          const [updated] = await BuyOrder.update(
            { points_alert_at: new Date() },
            {
              where: {
                id: ev.buyOrderId,
                [Op.or]: [
                  { points_alert_at: null },
                  { points_alert_at: { [Op.lt]: new Date(Date.now() - POINT_ALERT_COOLDOWN_HOURS * 3600000) } },
                ],
              },
            },
          );
          if (updated) {
            await notify(
              ev.userId,
              '⚠️ Tin mua chưa khớp được vì thiếu điểm',
              `Có cây phù hợp giá ${fmt(ev.need)} điểm nhưng ví của bạn còn thiếu ${fmt(ev.shortfall)} điểm. Vui lòng nạp thêm điểm để hệ thống khớp tự động.`,
              [{ label: 'Cần thêm', value: `${fmt(ev.shortfall)} đ` }, { label: 'Tin mua', value: `#${ev.buyOrderId}` }],
              { subtype: 'TRADING_MATCH_ALERT', buy_order_id: ev.buyOrderId },
            );
          }
        }
      } catch (e) {
        console.error('[tradingMatch] dispatchEvents error:', e.message);
      }
    }
  },

  async matchByAge(age, opts = {}) {
    if (!(await this.isEnabled())) return { matched: 0, skipped: 'disabled' };
    const basePrice = await this.ageClassPrice(age);
    if (!(basePrice > 0)) return { matched: 0, skipped: 'no_price' };

    const allTrades = [];
    const allEvents = [];
    for (const method of ['point', 'banking']) {
      if (!(await this.methodEnabled(method))) continue;
      const r = await this.matchByAgeAndMethod(age, method, { basePrice, transaction: opts.transaction });
      allTrades.push(...(r.trades || []));
      allEvents.push(...(r.events || []));
    }
    if (!opts.transaction) await this.dispatchEvents(allEvents);
    return { matched: allTrades.length, trades: allTrades, events: allEvents };
  },

  async matchAll() {
    if (!(await this.isEnabled())) return { matched: 0, skipped: 'disabled' };
    const ages = await BuyOrder.findAll({
      where: { status: { [Op.in]: ['active', 'partially_matched'] }, remaining_quantity: { [Op.gt]: 0 } },
      attributes: [[sequelize.fn('DISTINCT', sequelize.col('age')), 'age']],
      raw: true,
    });
    let total = 0;
    for (const a of ages) {
      if (a.age != null) {
        const r = await this.matchByAge(a.age);
        total += r.matched || 0;
      }
    }
    return { matched: total };
  },
};

export default TradingMatchEngine;
