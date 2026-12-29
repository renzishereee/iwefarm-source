import { Op } from 'sequelize';
import Big from 'big.js';
import { Product, Trading, Transaction, User, Wallet } from '../models/index.js';
import { transferProductServices } from './ProductOwnershipService.js';
import { nowVn } from '../helpers/vnTime.js';

const isHarvestedProduct = (product) =>
  product?.status === 'harvested' || product?.inventory_status === 'harvested';

const lockWallets = async (userIds, transaction) => {
  const ids = [...new Set(userIds.map(Number).filter(Boolean))];
  const wallets = await Wallet.findAll({
    where: { user_id: { [Op.in]: ids }, type: 'user' },
    order: [['id', 'ASC']],
    lock: transaction.LOCK.UPDATE,
    transaction,
  });
  const byUser = new Map(wallets.map((w) => [Number(w.user_id), w]));
  return byUser;
};

export const settlePointTrade = async ({ sellOrder, buyOrder = null, buyerId, price, transaction, matchType = 'auto' }) => {
  const sellerId = Number(sellOrder.user_id);
  const buyer = Number(buyerId);
  if (!sellerId || !buyer) return { ok: false, reason: 'bad_params', message: 'Thiếu người mua hoặc người bán' };
  if (sellerId === buyer) return { ok: false, reason: 'self_trade', message: 'Không thể tự mua cây của mình' };

  const amount = new Big(String(price || 0));
  if (amount.lte(0)) return { ok: false, reason: 'bad_price', message: 'Giá khớp không hợp lệ' };

  const product = await Product.findByPk(sellOrder.product_id, { transaction, lock: transaction.LOCK.UPDATE });
  if (!product || isHarvestedProduct(product)) {
    return { ok: false, reason: 'product_invalid', message: 'Cây đã thu hoạch hoặc không còn đủ điều kiện giao dịch' };
  }
  if (Number(product.user_id) !== sellerId) {
    return { ok: false, reason: 'product_moved', message: 'Cây không còn thuộc người bán' };
  }

  const wallets = await lockWallets([buyer, sellerId], transaction);
  const buyerWallet = wallets.get(buyer);
  if (!buyerWallet) return { ok: false, reason: 'no_wallet', message: 'Người mua chưa có ví điểm' };

  let sellerWallet = wallets.get(sellerId);
  if (!sellerWallet) {
    sellerWallet = await Wallet.create({ user_id: sellerId, type: 'user', balance: 0 }, { transaction });
  }

  const buyerBalance = new Big(String(buyerWallet.balance || 0));
  if (buyerBalance.lt(amount)) {
    return {
      ok: false,
      reason: 'insufficient_points',
      message: 'Người mua không đủ điểm để khớp lệnh',
      shortfall: Number(amount.minus(buyerBalance).toFixed(0)),
    };
  }

  const now = nowVn();

  buyerWallet.balance = buyerBalance.minus(amount).toFixed(2);
  await buyerWallet.save({ transaction });
  const buyerTx = await Transaction.create({
    wallet_id: buyerWallet.id,
    user_id: buyer,
    type: 'purchase',
    fluctuation_type: 'decrease',
    amount: amount.toFixed(2),
    balance_after: buyerWallet.balance,
    status: 'completed',
    note: `Mua cây ${product.code || product.name} bằng điểm (khớp ${matchType === 'auto' ? 'tự động' : 'trực tiếp'})`,
  }, { transaction });

  sellerWallet.balance = new Big(String(sellerWallet.balance || 0)).plus(amount).toFixed(2);
  await sellerWallet.save({ transaction });
  await Transaction.create({
    wallet_id: sellerWallet.id,
    user_id: sellerId,
    type: 'transfer_in',
    fluctuation_type: 'increase',
    amount: amount.toFixed(2),
    balance_after: sellerWallet.balance,
    status: 'completed',
    note: `Bán cây ${product.code || product.name} qua Mua bán cây (nhận bằng điểm)`,
  }, { transaction });

  product.user_id = buyer;
  product.is_locked = false;
  await product.save({ transaction });
  await transferProductServices({
    productId: product.id,
    fromUserId: sellerId,
    toUserId: buyer,
    transaction,
  });

  const trading = await Trading.create({
    trading_quantity: 1,
    status: 'completed',
    buy_order_id: buyOrder?.id || null,
    matched_price: Number(amount.toFixed(0)),
    matched_at: now,
    created_at: now,
    paid_at: now,
    confirmed_at: now,
    completed_at: now,
    transfer_date: now,
    settle_method: 'point',
    match_type: matchType,
  }, { transaction });
  await trading.setSellOrder(sellOrder.id, { transaction });
  await trading.setUser(buyer, { transaction });

  sellOrder.remaining_quantity = Number(sellOrder.remaining_quantity) - 1;
  sellOrder.price = Number(amount.toFixed(0));
  sellOrder.status = sellOrder.remaining_quantity > 0 ? 'active' : 'completed';
  await sellOrder.save({ transaction });

  if (buyOrder) {
    buyOrder.remaining_quantity = Number(buyOrder.remaining_quantity) - 1;
    buyOrder.status = buyOrder.remaining_quantity > 0 ? 'partially_matched' : 'completed';
    await buyOrder.save({ transaction });
  }

  await User.increment('completed_trades_count', { by: 1, where: { id: [buyer, sellerId] }, transaction });

  return {
    ok: true,
    trading,
    product,
    price: Number(amount.toFixed(0)),
    buyerTransactionId: buyerTx.id,
    buyerId: buyer,
    sellerId,
  };
};

export default { settlePointTrade };
