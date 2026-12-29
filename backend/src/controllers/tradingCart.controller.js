import { Op } from 'sequelize';
import {
    TradingCartItem, SellOrder, SellOrderPaymentMethod, Banking, User, Product,
    Trading, SellListing, Cell, Beds, Garden,
} from '../models/index.js';
import TradingFloor from '../helpers/tradingFloor.js';

const parsePositiveInt = (v) => { const n = Number.parseInt(v, 10); return Number.isNaN(n) || n <= 0 ? null : n; };
const baseFrom = (so) => {
    const pct = so.pct_adjust != null ? Number(so.pct_adjust) : null;
    return pct != null ? Math.round(Number(so.price) / (1 + pct / 100)) : Number(so.price);
};

export const addToCart = async (req, res) => {
    try {
        const userId = req.user.id;
        const sellOrderId = parsePositiveInt(req.body.sell_order_id);
        if (!sellOrderId) return res.status(400).json({ success: false, message: 'sell_order_id không hợp lệ' });

        const sellOrder = await SellOrder.findOne({
            where: { id: sellOrderId, status: 'active', remaining_quantity: { [Op.gt]: 0 } },
            include: [{ model: SellOrderPaymentMethod, where: { payment_method: 'banking' }, required: true, attributes: ['id'] }],
        });
        if (!sellOrder) return res.status(404).json({ success: false, message: 'Lệnh bán không tồn tại hoặc không nhận chuyển khoản' });
        if (Number(sellOrder.user_id) === Number(userId)) return res.status(400).json({ success: false, message: 'Không thể thêm lệnh bán của chính mình' });

        await TradingCartItem.findOrCreate({ where: { user_id: userId, sell_order_id: sellOrderId }, defaults: { user_id: userId, sell_order_id: sellOrderId } });
        const count = await TradingCartItem.count({ where: { user_id: userId } });
        return res.status(201).json({ success: true, message: 'Đã thêm vào giỏ', cart_count: count });
    } catch (error) {
        console.error('addToCart error:', error);
        return res.status(500).json({ success: false, message: 'Lỗi server khi thêm vào giỏ' });
    }
};

export const getCart = async (req, res) => {
    try {
        const userId = req.user.id;
        const items = await TradingCartItem.findAll({
            where: { user_id: userId },
            include: [{
                model: SellOrder,
                include: [
                    { model: User, attributes: ['id', 'full_name'] },
                    { model: SellOrderPaymentMethod, attributes: ['id', 'payment_method'], include: [{ model: Banking }] },
                    { model: SellListing, attributes: ['id', 'note', 'contact_phone', 'contact_zalo', 'contact_telegram', 'contact_time'], required: false },
                    { model: Product, attributes: ['id', 'code', 'name', 'name_en', 'age', 'images'], include: [{ model: Cell, attributes: ['id', 'number'], include: [{ model: Beds, attributes: ['id', 'name'], include: [{ model: Garden, attributes: ['id', 'name'] }] }] }] },
                ],
            }],
            order: [['id', 'DESC']],
        });

        const staleIds = [];
        const valid = [];
        for (const it of items) {
            const so = it.SellOrder;
            if (!so || so.status !== 'active' || so.remaining_quantity <= 0) { staleIds.push(it.id); continue; }
            valid.push(it);
        }
        if (staleIds.length) await TradingCartItem.destroy({ where: { id: staleIds } });

        const groups = {};
        for (const it of valid) {
            const so = it.SellOrder;
            const sellerId = so.User?.id;
            if (!groups[sellerId]) {
                const bankPm = (so.SellOrderPaymentMethods || []).find((pm) => pm.payment_method === 'banking' && pm.Banking);
                groups[sellerId] = {
                    seller: { id: sellerId, full_name: so.User?.full_name },
                    banking: bankPm?.Banking ? { bank_name: bankPm.Banking.bank_name, account_number: bankPm.Banking.account_number, account_name: bankPm.Banking.account_name } : null,
                    listing: so.SellListing || null,
                    items: [],
                    subtotal: 0,
                };
            }
            groups[sellerId].items.push({
                sell_order_id: so.id,
                price: Number(so.price),
                base_price: baseFrom(so),
                pct_adjust: so.pct_adjust != null ? Number(so.pct_adjust) : null,
                Product: so.Product,
            });
            groups[sellerId].subtotal += Number(so.price);
        }
        const sellers = Object.values(groups);
        const total = sellers.reduce((s, g) => s + g.subtotal, 0);
        return res.json({ success: true, data: { sellers, total, count: valid.length, removed_stale: staleIds.length } });
    } catch (error) {
        console.error('getCart error:', error);
        return res.status(500).json({ success: false, message: 'Lỗi server khi lấy giỏ hàng' });
    }
};

export const removeFromCart = async (req, res) => {
    try {
        const userId = req.user.id;
        const sellOrderId = parsePositiveInt(req.params.sellOrderId);
        if (!sellOrderId) return res.status(400).json({ success: false, message: 'sell_order_id không hợp lệ' });
        await TradingCartItem.destroy({ where: { user_id: userId, sell_order_id: sellOrderId } });
        const count = await TradingCartItem.count({ where: { user_id: userId } });
        return res.json({ success: true, message: 'Đã xoá khỏi giỏ', cart_count: count });
    } catch (error) {
        console.error('removeFromCart error:', error);
        return res.status(500).json({ success: false, message: 'Lỗi server khi xoá giỏ' });
    }
};

export const getCartCount = async (req, res) => {
    try {
        const count = await TradingCartItem.count({ where: { user_id: req.user.id } });
        return res.json({ success: true, cart_count: count });
    } catch (error) {
        return res.status(500).json({ success: false, message: 'Lỗi server' });
    }
};

export const checkoutCart = async (req, res) => {
    try {
        const userId = req.user.id;

        const buyer = await User.findByPk(userId, { attributes: ['id', 'full_name'] });
        const items = await TradingCartItem.findAll({ where: { user_id: userId } });
        if (!items.length) return res.status(400).json({ success: false, message: 'Giỏ hàng trống' });

        const groups = {};
        const failed = [];
        for (const it of items) {
            const sellOrder = await SellOrder.findOne({
                where: { id: it.sell_order_id, status: 'active', remaining_quantity: { [Op.gt]: 0 } },
                include: [{ model: User, attributes: ['id', 'full_name'] }, { model: Product, attributes: ['id', 'name', 'name_en', 'code'] }],
            });
            if (!sellOrder) { failed.push({ sell_order_id: it.sell_order_id, reason: 'Không còn khả dụng' }); await it.destroy(); continue; }
            if (Number(sellOrder.user_id) === Number(userId)) { failed.push({ sell_order_id: it.sell_order_id, reason: 'Lệnh của chính bạn' }); await it.destroy(); continue; }

            const trading = await Trading.create({ trading_quantity: 1, status: 'trading' });
            await trading.setSellOrder(sellOrder);
            await trading.setUser(buyer);
            const pay = await TradingFloor.payBuyOrderByBanking(sellOrder, trading);
            if (!pay.success) { failed.push({ sell_order_id: it.sell_order_id, reason: pay.message || 'Lỗi thanh toán' }); await trading.destroy(); continue; }

            const sellerId = sellOrder.User.id;
            if (!groups[sellerId]) {
                groups[sellerId] = {
                    seller: { id: sellerId, full_name: sellOrder.User.full_name },
                    banking: pay.bankingInfo ? { bank_name: pay.bankingInfo.bank_name, account_number: pay.bankingInfo.account_number, account_name: pay.bankingInfo.account_name } : null,
                    items: [], subtotal: 0,
                };
            }
            groups[sellerId].items.push({
                trading_id: trading.id,
                sell_order_id: sellOrder.id,
                product_name: sellOrder.Product?.name,
                product_code: sellOrder.Product?.code,
                price: Number(sellOrder.price),
                transfer_content: pay.trading?.transfer_content || trading.transfer_content,
            });
            groups[sellerId].subtotal += Number(sellOrder.price);
            await it.destroy();
        }

        const blocks = Object.values(groups);
        if (!blocks.length) return res.status(400).json({ success: false, message: 'Không có cây nào đặt được', failed });
        const total = blocks.reduce((s, g) => s + g.subtotal, 0);
        return res.status(201).json({ success: true, message: `Đã tạo giao dịch cho ${blocks.reduce((n, g) => n + g.items.length, 0)} cây`, data: { blocks, total, failed } });
    } catch (error) {
        console.error('checkoutCart error:', error);
        return res.status(500).json({ success: false, message: 'Lỗi server khi thanh toán giỏ' });
    }
};
