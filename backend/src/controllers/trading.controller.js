import {
    SellOrder, SellOrderPaymentMethod, Banking, User, Product, Trading, Wallet,
    Complain, Cell, Beds, Garden, BuyOrder
} from "../models/index.js";
import { Op, QueryTypes } from "sequelize";
import { sequelize } from "../config/database.js";
import TradingFloor from "../helpers/tradingFloor.js";
import Common from "../helpers/Common.js";
import {NotificationService} from '../services/NotificationService.js';
import { sendAndPersistToUser } from '../helpers/notificationHelper.js';
import { sendAdminStaffNotification } from "../helpers/notificationOtherHelper.js";
import socketService from '../services/socketService.js';
import { transferProductServices } from "../services/ProductOwnershipService.js";
import TradingMatchEngine from "../services/TradingMatchEngine.js";
import { getConfirmWindowMinutes, getPaymentWindowMinutes } from "../helpers/tradingWindows.js";
import { nowVn, isPastVn, vnPlusMinutes } from "../helpers/vnTime.js";

const formatCurrency = (amount) => new Intl.NumberFormat('vi-VN', {
  style: 'currency',
  currency: 'VND',
}).format(Number(amount) || 0);

const isHarvestedProduct = (product) =>
    product?.status === 'harvested' || product?.inventory_status === 'harvested';

const parsePositiveInt = (value, fallback = null) => {
    const number = Number(value);
    return Number.isInteger(number) && number > 0 ? number : fallback;
};

const parsePagination = (query, defaultLimit = 10) => {
    const page = parsePositiveInt(query.page, 1);
    const limit = Math.min(parsePositiveInt(query.limit, defaultLimit), 100);
    return { page, limit, offset: (page - 1) * limit };
};

const emitSellOrderUpdate = async (sellOrderId) => {
  try {
    const updatedSellOrder = await SellOrder.findByPk(sellOrderId, {
      include: [
        { 
          model: SellOrderPaymentMethod, 
          attributes: ['id', 'payment_method']
        },
        { 
          model: User, 
          attributes: ['id', 'full_name'],
          where: { is_active: true },
          required: true
        },
        {
          model: Product,
          attributes: ['id', 'name', 'name_en', 'age', 'status', 'birth_date', 'images'],
          include: [
            {
              model: Cell,
              attributes: ['id', 'number'],
              include: [
                {
                  model: Beds,
                  attributes: ['id', 'name'],
                  include: [
                    { 
                      model: Garden, 
                      attributes: ['id', 'name', 'location'] 
                    }
                  ]
                }
              ]
            }
          ]
        }
      ]
    });

    if (!updatedSellOrder) {
      console.error('SellOrder not found for emit:', sellOrderId);
      return;
    }

    const shouldRemove = updatedSellOrder.remaining_quantity <= 0 || updatedSellOrder.status !== 'active';

    if (shouldRemove) {
      socketService.io?.of('/trading')?.emit('sellOrderRemoved', {
        success: true,
        id: updatedSellOrder.id,
        event: 'sell_order_removed'
      });
      console.log(`Emitted sellOrderRemoved: ID ${updatedSellOrder.id}`);
    } else {
      socketService.io?.of('/trading')?.emit('sellOrderUpdated', {
        success: true,
        data: updatedSellOrder,
        event: 'sell_order_updated'
      });
      console.log(`Emitted sellOrderUpdated: ID ${updatedSellOrder.id}, remaining ${updatedSellOrder.remaining_quantity}`);
    }

    const sellerId = updatedSellOrder.User?.id || updatedSellOrder.user_id;
    if (sellerId) {
      try {
        socketService.io?.of('/trading')?.to(`user_${sellerId}`).emit('sellerSellOrderUpdated', {
          success: true,
          data: updatedSellOrder,
          event: 'seller_sell_order_updated'
        });
        console.log(`Emitted sellerSellOrderUpdated to seller ${sellerId}: ID ${updatedSellOrder.id}, status ${updatedSellOrder.status}`);
      } catch (sellerEmitErr) {
        console.error('Emit sellerSellOrderUpdated error:', sellerEmitErr);
      }
    }
  } catch (error) {
    console.error('Error emitting sell order update:', error);
  }
};

const sendHasNewBuyerNotification = async (buyerName, productName, paymentMethod, user, amount) => {
  try {
    const notificationTemplate = NotificationService.createNotificationTemplate('HAS_NEW_BUYER', {
      buyerName: buyerName,
      sellerName: user?.full_name,
      productName: productName,
      paymentMethod: paymentMethod,
      amount: formatCurrency(amount),
    });

    if (notificationTemplate) {
      await sendAndPersistToUser(user.id, notificationTemplate);
    }
  } catch (error) {
    console.error('Send order created notification error:', error);
  }
};

const sendWaitingForConfirmationNotification = async (buyerName, productName, user, amount) => {
  try {
    const notificationTemplate = NotificationService.createNotificationTemplate('WAITING_FOR_CONFIRMATION', {
      buyerName: buyerName,
      sellerName: user?.full_name,
      productName: productName,
      amount: formatCurrency(amount),
    });

    if (notificationTemplate) {
      await sendAndPersistToUser(user.id, notificationTemplate);
    }
  } catch (error) {
    console.error('Send order created notification error:', error);
  }
};

const sendSellerConfirmationNotification = async (productName, user, sellerName, amount) => {
  try {
    const notificationTemplate = NotificationService.createNotificationTemplate('SELLER_CONFIRMED', {
      productName: productName,
      sellerName,
      amount: formatCurrency(amount),
    });

    if (notificationTemplate) {
      await sendAndPersistToUser(user.id, notificationTemplate);
    }
  } catch (error) {
    console.error('Send order created notification error:', error);
  }
};




export const createBuyOrder = async (req, res) => {
    try {
        const userId = req.user.id;

        const { sell_order_id, payment_method } = req.body;
        const sellOrderId = parsePositiveInt(sell_order_id);
        if (!sell_order_id || !payment_method) {
            return res.status(400).json({ success: false, message: 'Thiếu thông tin bắt buộc (sell_order_id, payment_method)' });
        }
        if (!sellOrderId) {
            return res.status(400).json({ success: false, message: 'sell_order_id không hợp lệ' });
        }

        const sellOrder = await SellOrder.findOne({
            where: { id: sellOrderId, status: 'active', remaining_quantity: { [Op.gt]: 0 } },
            include: [{ model: User, attributes: ['id', 'full_name'] }]
        });

        if (!sellOrder) {
            return res.status(404).json({ success: false, message: 'Lệnh bán không tồn tại' });
        }
        if (sellOrder.User.id === userId) {
            return res.status(400).json({ success: false, message: 'Không thể mua lệnh bán của chính mình' });
        }
        const validPaymentMethods = await SellOrderPaymentMethod.findAll({
            where: { sell_order_id: sellOrder.id }
        });
        const validMethods = validPaymentMethods.map(pm => pm.payment_method);

        if (!validMethods.includes(payment_method)) {
            return res.status(400).json({ success: false, message: 'Phương thức thanh toán không hợp lệ' });
        }
        const user = await User.findByPk(userId, {
            include: [
                { model: Wallet, as: 'wallet' }
            ]
        });
        if (!user.wallet) {
            return res.status(400).json({ success: false, message: 'Người dùng chưa có ví, không thể thực hiện giao dịch' });
        }
        if (payment_method === 'point') {
            if (user.wallet.balance < sellOrder.price) {
                return res.status(400).json({ success: false, message: 'Không đủ điểm để thanh toán lệnh mua' });
            }
        }

        const trading = await Trading.create({
            trading_quantity: 1,
            status: 'trading'
        });
        await trading.setSellOrder(sellOrder);
        await trading.setUser(user);

        if (payment_method === 'point') {
            const wallet = await Wallet.findOne({ where: { user_id: userId } });
            const paymentResult = await TradingFloor.payBuyOrderByPoint(wallet, sellOrder, trading);
            if (!paymentResult.success) {
                await trading.destroy();
                return res.status(400).json(paymentResult);
            }
            const product = await sellOrder.getProduct();
            sendHasNewBuyerNotification(user.full_name, product.name, 'Điểm', sellOrder.User, sellOrder.price);
            
            await emitSellOrderUpdate(sellOrder.id);
            
            return res.status(201).json(paymentResult);

        } else if (payment_method === 'banking') {
            const paymentResult = await TradingFloor.payBuyOrderByBanking(sellOrder, trading);
            if (!paymentResult.success) {
                await trading.destroy();
                return res.status(400).json(paymentResult);
            }
            return res.status(201).json(paymentResult);
        } else {
            await trading.destroy();
            return res.status(400).json({ success: false, message: 'Phương thức thanh toán không được hỗ trợ' });
        }
    }
    catch (error) {
        console.error('Create buy order error:', error);
        return res.status(500).json({ success: false, message: 'Lỗi server khi tạo lệnh mua' });
    }
}


export const marketBuy = async (req, res) => {
    try {
        const userId = req.user.id;

        const age = parsePositiveInt(req.body.age);
        if (!age) return res.status(400).json({ success: false, message: 'Vui lòng chọn độ tuổi cây muốn mua' });

        const best = await SellOrder.findOne({
            where: { status: 'active', remaining_quantity: { [Op.gt]: 0 }, user_id: { [Op.ne]: userId } },
            include: [
                { model: Product, required: true, where: { age, is_disputed: false } },
                { model: SellOrderPaymentMethod, required: true, where: { payment_method: 'banking' } },
            ],
            order: [['price', 'ASC'], ['id', 'ASC']],
        });
        if (!best) {
            return res.status(404).json({ success: false, message: 'Không có lệnh bán phù hợp (cùng tuổi, chuyển khoản) để mua ngay' });
        }
        req.body.sell_order_id = best.id;
        req.body.payment_method = 'banking';
        return createBuyOrder(req, res);
    } catch (error) {
        console.error('marketBuy error:', error);
        return res.status(500).json({ success: false, message: 'Lỗi máy chủ khi mua ngay' });
    }
};

export const uploadPaymentProof = async (req, res) => {
    try {
        const userId = req.user.id;
        const { trading_id } = req.body;
        const tradingId = parsePositiveInt(trading_id);
        if (!trading_id) {
            return res.status(400).json({ success: false, message: 'Thiếu thông tin bắt buộc (trading_id)' });
        }
        if (!tradingId) {
            return res.status(400).json({ success: false, message: 'trading_id không hợp lệ' });
        }
        const trading = await Trading.findOne({
            where: { id: tradingId, user_id: userId },
            include: [
                {
                    model: SellOrder,
                    required: true,
                    include: [
                        {
                            model: SellOrderPaymentMethod,
                            required: true,
                            where: { payment_method: 'banking' }
                        }
                    ]
                }
            ]
        });
        if (!trading) {
            return res.status(404).json({ success: false, message: 'Lệnh mua không tồn tại' });
        }
        if (trading.status !== 'trading') {
            return res.status(400).json({ success: false, message: 'Lệnh mua không ở trạng thái chờ thanh toán' });
        }
        if (isPastVn(trading.payment_deadline)) {
            return res.status(400).json({
                success: false,
                message: 'Đã quá hạn chuyển khoản của giao dịch này. Vui lòng chọn lại cây muốn mua.',
            });
        }
        if (!req.file) {
            return res.status(400).json({ success: false, message: 'Chưa có file ảnh đính kèm' });
        }
        const url = await Common.uploadImageToCloudinary(req.file);
        if (!url) {
            return res.status(500).json({ success: false, message: 'Lỗi khi tải ảnh lên Cloudinary' });
        }
        trading.transfer_image = url.secure_url;
        trading.paid_at = nowVn();
        trading.transfer_date = nowVn();
        if (!trading.settle_method) trading.settle_method = 'banking';
        await trading.save();

        const sellOrder = await trading.getSellOrder();
        sellOrder.status = 'waiting_for_confirmation';
        await sellOrder.save();

        await emitSellOrderUpdate(sellOrder.id);

        const buyer = await trading.getUser();
        const product = await sellOrder.getProduct();
        const seller = await sellOrder.getUser();
        sendWaitingForConfirmationNotification(buyer.full_name, product.name, seller, sellOrder.price);
        const confirmMinutes = await getConfirmWindowMinutes();
        const confirmText = confirmMinutes >= 1440
            ? `${Math.round(confirmMinutes / 1440)} ngày`
            : `${confirmMinutes} phút`;
        return res.status(200).json({
            success: true,
            message: `Đã tải ảnh biên lai thanh toán lên, chờ người bán xác nhận trong ${confirmText}`,
            confirm_minutes: confirmMinutes,
        });
    }
    catch (error) {
        console.error('Upload payment proof error:', error);
        return res.status(500).json({ success: false, message: 'Lỗi server khi tải ảnh biên lai thanh toán' });
    }
}

export const confirmReceivedMoney = async (req, res) => {
    const t = await sequelize.transaction();
    try {
        const userId = req.user.id;
        const { sell_order_id, trading_id } = req.body;
        const sellOrderId = parsePositiveInt(sell_order_id);
        const tradingId = parsePositiveInt(trading_id);
        if (!sell_order_id || !trading_id) {
            await t.rollback();
            return res.status(400).json({ success: false, message: 'Thiếu thông tin bắt buộc (sell_order_id, trading_id)' });
        }
        if (!sellOrderId || !tradingId) {
            await t.rollback();
            return res.status(400).json({ success: false, message: 'sell_order_id hoặc trading_id không hợp lệ' });
        }
        const sellOrder = await SellOrder.findOne({ 
            where: { id: sellOrderId, user_id: userId, status: 'waiting_for_confirmation' },
            transaction: t
        });
        if (!sellOrder) {
            await t.rollback();
            return res.status(404).json({ success: false, message: 'Lệnh bán không tồn tại' });
        }
        const trading = await Trading.findOne({
            where: { id: tradingId },
            transaction: t,
            include: [
                {
                    model: SellOrder,
                    required: true,
                    where: { user_id: userId },
                    include: [
                        {
                            model: SellOrderPaymentMethod,
                            required: true,
                            where: { payment_method: 'banking' }
                        }
                    ]
                }
            ]
        });
        if (!trading) {
            await t.rollback();
            return res.status(404).json({ success: false, message: 'Lệnh mua không tồn tại' });
        }
        if (trading.status !== 'trading') {
            await t.rollback();
            return res.status(400).json({ success: false, message: 'Lệnh mua không ở trạng thái chờ thanh toán' });
        }
        if (!trading.transfer_image) {
            await t.rollback();
            return res.status(400).json({ success: false, message: 'Người mua chưa tải ảnh biên lai thanh toán' });
        }

        sellOrder.status = 'completed';
        sellOrder.remaining_quantity -= 1;
        await sellOrder.save({ transaction: t });
        trading.status = 'completed';
        const confirmedAt = nowVn();
        trading.confirmed_at = confirmedAt;
        trading.completed_at = confirmedAt;
        if (!trading.settle_method) trading.settle_method = 'banking';
        await trading.save({ transaction: t });
        
        const product = await Product.findByPk(sellOrder.product_id, { transaction: t });
        if (!product || isHarvestedProduct(product)) {
            await t.rollback();
            return res.status(400).json({ success: false, message: 'Cây đã thu hoạch hoặc không còn đủ điều kiện giao dịch' });
        }
        if (Number(product.user_id) !== Number(userId)) {
            await t.rollback();
            return res.status(400).json({ success: false, message: 'Cây không còn thuộc người bán' });
        }
        const buyer = await trading.getUser({ transaction: t });
        const seller = await User.findByPk(userId, { attributes: ['id', 'full_name'], transaction: t });
        await User.increment('completed_trades_count', { by: 1, where: { id: [userId, buyer.id] }, transaction: t });
        product.user_id = buyer.id;
        product.is_locked = false;
        await product.save({ transaction: t });
        await transferProductServices({
            productId: product.id,
            fromUserId: userId,
            toUserId: buyer.id,
            transaction: t,
        });

        if (trading.buy_order_id) {
            await BuyOrder.update(
                { status: 'completed', updated_at: new Date() },
                { where: { id: trading.buy_order_id, remaining_quantity: { [Op.lte]: 0 } }, transaction: t }
            );
        }

        await t.commit();
        
        try {
            await emitSellOrderUpdate(sellOrder.id);
        } catch (emitErr) {
            console.error('Emit sell order update error:', emitErr);
        }

        try {
            const updatedTrading = await Trading.findByPk(trading.id, {
                include: [
                    {
                        model: SellOrder,
                        include: [{ model: Product }]
                    },
                    { model: BuyOrder },
                    { model: Complain, attributes: ['id'] }
                ]
            });

            if (updatedTrading && buyer) {
                socketService.io?.of('/trading')?.to(`user_${buyer.id}`).emit('tradingUpdated', {
                    success: true,
                    data: updatedTrading,
                    event: 'trading_completed'
                });
                console.log(`Emitted tradingUpdated to buyer ${buyer.id}: Trading ID ${trading.id}`);
            }
        } catch (emitErr) {
            console.error('Emit tradingUpdated error:', emitErr);
        }

        try {
            const updatedTrading = await Trading.findByPk(trading.id, {
                include: [
                    {
                        model: SellOrder,
                        include: [{ model: Product }]
                    },
                    { model: Complain, attributes: ['id'] }
                ]
            });

            if (updatedTrading && buyer) {
                socketService.io?.of('/trading')?.to(`user_${buyer.id}`).emit('tradingUpdated', {
                    success: true,
                    data: updatedTrading,
                    event: 'trading_completed'
                });
                console.log(`Emitted tradingUpdated to buyer ${buyer.id}: Trading ID ${trading.id}`);
            }
        } catch (emitErr) {
            console.error('Emit tradingUpdated error:', emitErr);
        }

        try {
            sendSellerConfirmationNotification(product.name, buyer, seller?.full_name, sellOrder.price);
        } catch (notifyErr) {
            console.error('Seller confirmation notification error:', notifyErr);
        }
        return res.status(200).json({ success: true, message: 'Xác nhận đã nhận được tiền thành công' });
    }
    catch (error) {
        if (!t.finished) await t.rollback();
        console.error('Confirm received money error:', error);
        return res.status(500).json({ success: false, message: 'Lỗi server khi xác nhận đã nhận được tiền' });
    }
}

export const rejectPaymentProof = async (req, res) => {
    const t = await sequelize.transaction();
    try {
        const tradingId = parsePositiveInt(req.body.trading_id);
        const reason = String(req.body.reason || '').trim();
        if (!tradingId) {
            await t.rollback();
            return res.status(400).json({ success: false, message: 'trading_id không hợp lệ' });
        }
        if (!reason) {
            await t.rollback();
            return res.status(400).json({ success: false, message: 'Vui lòng nhập lý do chưa nhận được tiền' });
        }

        const trading = await Trading.findByPk(tradingId, {
            include: [{ model: SellOrder }],
            transaction: t,
            lock: t.LOCK.UPDATE,
        });
        const sellOrder = trading?.SellOrder;
        if (!trading || !sellOrder) {
            await t.rollback();
            return res.status(404).json({ success: false, message: 'Không tìm thấy giao dịch' });
        }
        if (Number(sellOrder.user_id) !== Number(req.user.id)) {
            await t.rollback();
            return res.status(403).json({ success: false, message: 'Bạn không phải người bán của giao dịch này' });
        }
        if (trading.status !== 'trading' || !trading.transfer_image) {
            await t.rollback();
            return res.status(400).json({ success: false, message: 'Giao dịch chưa có biên lai để yêu cầu gửi lại' });
        }
        if (Number(trading.proof_reject_count || 0) >= 2) {
            await t.rollback();
            return res.status(400).json({ success: false, message: 'Đã yêu cầu gửi lại biên lai 2 lần. Vui lòng hủy giao dịch hoặc gửi khiếu nại.' });
        }

        const paymentMinutes = await getPaymentWindowMinutes(t);
        trading.transfer_image = null;
        trading.paid_at = null;
        trading.proof_reject_count = Number(trading.proof_reject_count || 0) + 1;
        trading.payment_deadline = vnPlusMinutes(paymentMinutes);
        trading.cancel_reason = `Yêu cầu gửi lại biên lai: ${reason}`.slice(0, 255);
        await trading.save({ transaction: t });
        sellOrder.status = 'banking_transfering';
        await sellOrder.save({ transaction: t });
        await t.commit();

        await sendAndPersistToUser(trading.user_id, {
            title: 'Vui lòng gửi lại biên lai',
            body: reason,
            data: { type: 'OTHER', kind: 'payment_proof_rejected', trading_id: trading.id },
            action_url: '/trading-floor',
        }).catch(() => {});
        return res.json({
            success: true,
            message: `Đã yêu cầu người mua gửi lại biên lai (lần ${trading.proof_reject_count}/2)`,
            data: { trading_id: trading.id, payment_deadline: trading.payment_deadline },
        });
    } catch (error) {
        if (!t.finished) await t.rollback();
        console.error('rejectPaymentProof error:', error);
        return res.status(500).json({ success: false, message: 'Lỗi server khi yêu cầu gửi lại biên lai' });
    }
};

export const cancelTradingBySeller = async (req, res) => {
    const t = await sequelize.transaction();
    try {
        const tradingId = parsePositiveInt(req.body.trading_id);
        const reason = String(req.body.reason || '').trim();
        if (!tradingId || !reason) {
            await t.rollback();
            return res.status(400).json({ success: false, message: 'Thiếu giao dịch hoặc lý do hủy' });
        }
        const trading = await Trading.findByPk(tradingId, {
            include: [{ model: SellOrder }],
            transaction: t,
            lock: t.LOCK.UPDATE,
        });
        const sellOrder = trading?.SellOrder;
        if (!trading || !sellOrder) {
            await t.rollback();
            return res.status(404).json({ success: false, message: 'Không tìm thấy giao dịch' });
        }
        if (Number(sellOrder.user_id) !== Number(req.user.id)) {
            await t.rollback();
            return res.status(403).json({ success: false, message: 'Bạn không phải người bán của giao dịch này' });
        }
        if (trading.status !== 'trading') {
            await t.rollback();
            return res.status(400).json({ success: false, message: 'Giao dịch không còn ở trạng thái có thể hủy' });
        }

        trading.status = 'cancelled';
        trading.cancelled_at = nowVn();
        trading.cancel_reason = reason.slice(0, 255);
        await trading.save({ transaction: t });

        sellOrder.status = 'active';
        sellOrder.remaining_quantity = Math.max(1, Number(sellOrder.remaining_quantity || 0));
        await sellOrder.save({ transaction: t });
        if (sellOrder.product_id) {
            await Product.update({ is_locked: true }, { where: { id: sellOrder.product_id }, transaction: t });
        }
        if (trading.buy_order_id) {
            const buyOrder = await BuyOrder.findByPk(trading.buy_order_id, { transaction: t, lock: t.LOCK.UPDATE });
            if (buyOrder && !['cancelled', 'completed'].includes(buyOrder.status)) {
                const restored = Math.min(Number(buyOrder.quantity), Number(buyOrder.remaining_quantity || 0) + 1);
                buyOrder.remaining_quantity = restored;
                buyOrder.status = restored >= Number(buyOrder.quantity) ? 'active' : 'partially_matched';
                await buyOrder.save({ transaction: t });
            }
        }
        await t.commit();

        await sendAndPersistToUser(trading.user_id, {
            title: 'Giao dịch đã bị người bán hủy',
            body: reason,
            data: { type: 'OTHER', kind: 'trading_cancelled_by_seller', trading_id: trading.id },
            action_url: '/trading-floor',
        }).catch(() => {});
        return res.json({ success: true, message: 'Đã hủy giao dịch và đưa tin bán trở lại sàn' });
    } catch (error) {
        if (!t.finished) await t.rollback();
        console.error('cancelTradingBySeller error:', error);
        return res.status(500).json({ success: false, message: 'Lỗi server khi hủy giao dịch' });
    }
};

export const getOrderbook = async (req, res) => {
    try {
        const age = parsePositiveInt(req.query.age);
        if (!age) return res.status(400).json({ success: false, message: 'Thiếu hoặc sai tham số age' });

        const basePrice = await TradingMatchEngine.ageClassPrice(age);

        const sells = await SellOrder.findAll({
            where: { status: 'active', remaining_quantity: { [Op.gt]: 0 } },
            include: [
                { model: Product, required: true, attributes: ['id'], where: { age, is_disputed: false, is_locked: true } },
                { model: SellOrderPaymentMethod, required: true, attributes: ['id'], where: { payment_method: 'banking' } },
            ],
            attributes: ['id', 'price', 'pct_adjust', 'remaining_quantity', 'created_at'],
        });
        const buys = await BuyOrder.findAll({
            where: {
                status: { [Op.in]: ['active', 'partially_matched'] },
                remaining_quantity: { [Op.gt]: 0 },
                payment_method: 'banking',
                age,
                [Op.and]: [sequelize.literal('DATE_ADD(`BuyOrder`.`created_at`, INTERVAL `BuyOrder`.`trading_time` MINUTE) >= NOW()')],
            },
            attributes: ['id', 'price', 'pct_adjust', 'remaining_quantity', 'created_at'],
        });

        const aggregate = (orders, desc) => {
            const byPrice = new Map();
            for (const o of orders) {
                const price = TradingMatchEngine.limitOf(o, basePrice);
                if (!(price > 0)) continue;
                const lvl = byPrice.get(price) || { price, quantity: 0, orders: 0 };
                lvl.quantity += Number(o.remaining_quantity) || 0;
                lvl.orders += 1;
                byPrice.set(price, lvl);
            }
            const arr = Array.from(byPrice.values());
            arr.sort((a, b) => (desc ? b.price - a.price : a.price - b.price));
            return arr;
        };

        const asks = aggregate(sells, false);
        const bids = aggregate(buys, true);
        const bestAsk = asks.length ? asks[0].price : null;
        const bestBid = bids.length ? bids[0].price : null;

        return res.json({
            success: true,
            data: {
                age,
                base_price: basePrice,
                best_ask: bestAsk,
                best_bid: bestBid,
                spread: bestAsk != null && bestBid != null ? bestAsk - bestBid : null,
                asks,
                bids,
            },
        });
    } catch (error) {
        console.error('Get orderbook error:', error);
        return res.status(500).json({ success: false, message: 'Lỗi server khi lấy sổ lệnh' });
    }
};

export const getHistory = async (req, res) => {
    try {
        const age = req.query.age ? parsePositiveInt(req.query.age) : null;
        const limit = Math.min(parsePositiveInt(req.query.limit) || 50, 200);
        const offset = Math.max(parseInt(req.query.offset, 10) || 0, 0);
        const rows = await Trading.findAll({
            where: { status: 'completed' },
            include: [{
                model: SellOrder, required: true, attributes: ['id', 'price', 'updated_at'],
                include: [{ model: Product, required: !!age, attributes: ['id', 'age'], where: age ? { age } : undefined }],
            }],
            order: [[SellOrder, 'updated_at', 'DESC']],
            limit, offset,
        });
        const data = rows.map((tr) => ({
            id: tr.id,
            price: Number(tr.matched_price ?? tr.SellOrder?.price) || 0,
            quantity: tr.trading_quantity,
            age: tr.SellOrder?.Product?.age ?? null,
            traded_at: tr.SellOrder?.updated_at ?? tr.matched_at ?? tr.transfer_date,
        }));
        return res.json({ success: true, data });
    } catch (error) {
        console.error('Get trading history error:', error);
        return res.status(500).json({ success: false, message: 'Lỗi server khi lấy lịch sử giao dịch' });
    }
};

export const getPriceChart = async (req, res) => {
    try {
        const age = req.query.age ? parsePositiveInt(req.query.age) : null;
        const days = Math.min(parsePositiveInt(req.query.days) || 30, 365);
        const rows = await sequelize.query(
            `SELECT DATE(so.updated_at) AS d,
                    COUNT(*) AS trades,
                    SUM(t.trading_quantity) AS qty,
                    AVG(COALESCE(t.matched_price, so.price)) AS avg_price,
                    MIN(COALESCE(t.matched_price, so.price)) AS min_price,
                    MAX(COALESCE(t.matched_price, so.price)) AS max_price
             FROM tradings t JOIN sell_orders so ON so.id = t.sell_order_id
             ${age ? 'JOIN products p ON p.id = so.product_id' : ''}
             WHERE t.status = 'completed' AND so.updated_at >= DATE_SUB(NOW(), INTERVAL :days DAY)
             ${age ? 'AND p.age = :age' : ''}
             GROUP BY DATE(so.updated_at) ORDER BY d ASC`,
            { replacements: age ? { days, age } : { days }, type: QueryTypes.SELECT }
        );
        const data = rows.map((r) => ({
            date: r.d,
            trades: Number(r.trades),
            qty: Number(r.qty),
            avg_price: Math.round(Number(r.avg_price)),
            min_price: Number(r.min_price),
            max_price: Number(r.max_price),
        }));
        return res.json({ success: true, data });
    } catch (error) {
        console.error('Get price chart error:', error);
        return res.status(500).json({ success: false, message: 'Lỗi server khi lấy biểu đồ giá' });
    }
};

export const getIndex = async (req, res) => {
    try {
        const days = Math.min(parsePositiveInt(req.query.days) || 30, 365);
        const rows = await sequelize.query(
            `SELECT DATE(so.updated_at) AS d,
                    SUM(COALESCE(t.matched_price, so.price) * t.trading_quantity) AS gross,
                    SUM(t.trading_quantity) AS qty
             FROM tradings t JOIN sell_orders so ON so.id = t.sell_order_id
             WHERE t.status = 'completed' AND so.updated_at >= DATE_SUB(NOW(), INTERVAL :days DAY)
             GROUP BY DATE(so.updated_at) ORDER BY d ASC`,
            { replacements: { days }, type: QueryTypes.SELECT }
        );
        const series = rows.map((r) => ({
            date: r.d,
            vwap: Number(r.qty) ? Math.round(Number(r.gross) / Number(r.qty)) : 0,
            volume: Number(r.qty),
        }));
        const base = series.find((s) => s.vwap > 0) || null;
        const withIndex = series.map((s) => ({ ...s, index: base ? Math.round((s.vwap / base.vwap) * 10000) / 100 : null }));
        const current = withIndex.length ? withIndex[withIndex.length - 1] : null;
        const prev = withIndex.length > 1 ? withIndex[withIndex.length - 2] : null;
        return res.json({
            success: true,
            data: {
                base: base ? { date: base.date, vwap: base.vwap, index: 100 } : null,
                current: current ? {
                    ...current,
                    change_abs: prev ? current.vwap - prev.vwap : 0,
                    change_pct: prev && prev.vwap ? Math.round(((current.vwap - prev.vwap) / prev.vwap) * 10000) / 100 : 0,
                } : null,
                series: withIndex,
            },
        });
    } catch (error) {
        console.error('Get ginseng index error:', error);
        return res.status(500).json({ success: false, message: 'Lỗi server khi lấy chỉ số iWE Ginseng Index' });
    }
};

export const listBuyOrders = async (req, res) => {
    try {
        const userId = req.user.id;
        const { page, limit, offset } = parsePagination(req.query);
        const { count, rows } = await Trading.findAndCountAll({
            where: { status: 'trading' },
            include: [
                {
                    model: SellOrder,
                    required: true,
                    where: { user_id: userId },
                    attributes: ['id', 'price', 'trading_time'],
                    include: [{ model: Product }]
                },
                { model: User, attributes: ['id', 'full_name'] }
            ],
            order: [['id', 'DESC']],
            limit,
            offset
        });
        return res.status(200).json({
            success: true,
            buyOrders: rows,
            pagination: {
                currentPage: page,
                totalPages: Math.ceil(count / limit),
                totalItems: count,
                itemsPerPage: limit,
            },
        });
    }
    catch (error) {
        console.error('List buy orders error:', error);
        return res.status(500).json({ success: false, message: 'Lỗi server khi lấy danh sách lệnh mua' });
    }
}

export const getBuyOrderDetails = async (req, res) => {
    try {
        const userId = req.user.id;
        const { trading_id } = req.params;
        const tradingId = parsePositiveInt(trading_id);
        if (!trading_id) {
            return res.status(400).json({ success: false, message: 'Thiếu thông tin bắt buộc (trading_id)' });
        }
        if (!tradingId) {
            return res.status(400).json({ success: false, message: 'trading_id không hợp lệ' });
        }
        const trading = await Trading.findOne({
            where: { id: tradingId },
            include: [
                {
                    model: SellOrder,
                    required: true,
                    where: { user_id: userId },
                    include: [
                        { model: Product },
                        { model: SellOrderPaymentMethod }
                    ]
                },
                { model: User, attributes: ['id', 'full_name'], include: [{ model: Wallet, as: 'wallet' }] }
            ]
        });
        if (!trading) {
            return res.status(404).json({ success: false, message: 'Lệnh mua không tồn tại' });
        }
        return res.status(200).json({ success: true, trading });
    }
    catch (error) {
        console.error('Get buy order details error:', error);
        return res.status(500).json({ success: false, message: 'Lỗi server khi lấy thông tin lệnh mua' });
    }
}


export const listUserTradings = async (req, res) => {
    try {
        const userId = req.user.id;
        const { page, limit, offset } = parsePagination(req.query);
        const { count, rows } = await Trading.findAndCountAll({
            where: { user_id: userId },
            include: [
                {
                    model: SellOrder,
                    include: [{ model: Product }]
                },
                { model: BuyOrder },
                { model: Complain, attributes: ['id'] }
            ],
            order: [['id', 'DESC']],
            limit,
            offset
        });
        return res.status(200).json({
            success: true,
            tradings: rows,
            pagination: {
                currentPage: page,
                totalPages: Math.ceil(count / limit),
                totalItems: count,
                itemsPerPage: limit,
            },
        });
    } catch (error) {
        console.error('List user tradings error:', error);
        return res.status(500).json({ success: false, message: 'Lỗi server khi lấy danh sách giao dịch' });
    }
}
