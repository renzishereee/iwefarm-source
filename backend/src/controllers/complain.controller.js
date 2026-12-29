import { Complain, ComplainHistory, Trading, SellOrder, SellOrderPaymentMethod, User, Product } from "../models/index.js";
import { Op } from "sequelize";
import Common from "../helpers/Common.js";
import { sendAdminStaffNotification } from "../helpers/notificationOtherHelper.js";
import {NotificationService} from '../services/NotificationService.js';
import { sendAndPersistToUser } from '../helpers/notificationHelper.js';
import { sequelize } from "../config/database.js";
import { transferProductServices } from "../services/ProductOwnershipService.js";
import { logComplainHistory, COMPLAIN_STATUS_LABELS } from "./complainWorkflow.controller.js";
import { nowVn } from "../helpers/vnTime.js";

const isHarvestedProduct = (product) =>
    product?.status === 'harvested' || product?.inventory_status === 'harvested';

const parsePositiveInt = (value) => {
    const number = Number(value);
    return Number.isInteger(number) && number > 0 ? number : null;
};

const parsePagination = (query, defaultLimit = 10) => {
    const page = parsePositiveInt(query.page) || 1;
    const limit = Math.min(parsePositiveInt(query.limit) || defaultLimit, 100);
    return { page, limit, offset: (page - 1) * limit };
};

const sendSellerConfirmationNotification = async (productName, user, sellerName = null, amount = null) => {
  try {
    const notificationTemplate = NotificationService.createNotificationTemplate('SELLER_CONFIRMED', {
      productName: productName,
      sellerName,
      amount,
    });

    if (notificationTemplate) {
      await sendAndPersistToUser(user.id, notificationTemplate);
    }
  } catch (error) {
    console.error('Send order created notification error:', error);
  }
};


export const complainSeller = async (req, res) => {
    try {
        const userId = req.user.id;
        const { trading_id, reason } = req.body;
        const tradingId = parsePositiveInt(trading_id);
        if (!tradingId || !reason) {
            return res.status(400).json({ success: false, message: 'Thiếu thông tin bắt buộc (trading_id, reason)' });
        }
        const trading = await Trading.findOne({
            where: { id: tradingId, status: 'trading' },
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

        if (!trading || !trading.SellOrder) {
            return res.status(404).json({ success: false, message: 'Lệnh mua không tồn tại, hoặc trạng thái đã hủy/hoàn thành, hoặc lệnh bán không có payment_method là banking' });
        }
        const tradingBuyer = await trading.getUser();
        if (tradingBuyer.id !== userId) {
            return res.status(403).json({ success: false, message: 'Lệnh mua không thuộc về bạn' });
        }
        if (trading.SellOrder.status !== 'waiting_for_confirmation') {
            return res.status(400).json({ success: false, message: 'Lệnh mua không ở trạng thái chờ xác nhận' });
        }
        if (!trading.transfer_image) {
            return res.status(400).json({ success: false, message: 'Người mua chưa tải ảnh chuyển khoản thành công' });
        }
        
        const existing = await Complain.findOne({ where: { trading_id: trading.id } });
        if (existing) {
            return res.status(409).json({
                success: false,
                message: `Giao dịch này đã có khiếu nại (#${existing.id} — ${COMPLAIN_STATUS_LABELS[existing.status] || existing.status}). Vui lòng chờ kết quả xử lý.`,
                complain: existing,
            });
        }

        const newComplain = await Complain.create({
            reason,
            sell_order_id: trading.SellOrder.id,
            trading_id: trading.id,
            status: 'pending',
            created_at: nowVn(),
            updated_at: nowVn(),
        });

        await logComplainHistory({
            complainId: newComplain.id,
            action: 'created',
            toStatus: 'pending',
            note: reason,
            actorId: userId,
            actorRole: 'buyer',
        });
        
        const seller = await trading.SellOrder.getUser();
        const product = await trading.SellOrder.getProduct();
        sendAdminStaffNotification({
            title: `${tradingBuyer.full_name} khiếu nại người bán ${seller.full_name}`,
            body: `Người mua ${tradingBuyer.full_name} đã gửi khiếu nại về lệnh mua #${tradingId}. Lý do: ${reason}`,
            type: 'COMPLAINT_CREATED',
            data: {
                complain_id: newComplain.id,
                trading_id: tradingId,
                sell_order_id: trading.SellOrder.id,
                buyer_id: tradingBuyer.id,
                seller_id: seller.id,
                product_id: product?.id,
                amount: trading.SellOrder.price,
            },
            details: [
                { label: 'Người mua', value: tradingBuyer.full_name || tradingBuyer.id },
                { label: 'Người bán', value: seller.full_name || seller.id },
                { label: 'Sản phẩm/Cây', value: product?.name || product?.code || product?.id },
                { label: 'Giá trị', value: String(trading.SellOrder.price || '') },
                { label: 'Lệnh mua', value: `#${tradingId}` },
                { label: 'Lý do', value: reason },
            ].filter((item) => item.value),
        });

        return res.status(200).json({ 
            success: true, 
            message: 'Khiếu nại của bạn đã được ghi nhận. Bạn có thể theo dõi tiến độ và kết quả xử lý trong mục Khiếu nại của tôi.',
            complain: newComplain
        });
    }
    catch (error) {
        console.error('Complain seller error:', error);
        return res.status(500).json({ success: false, message: 'Internal server error' || 'Lỗi máy chủ' });
    }
}


export const getAllComplains = async (req, res) => {
    try {
        const { search, trading_id, status } = req.query;
        const { page, limit, offset } = parsePagination(req.query, 10);

        const where = {};
        if (status) {
            if (!['pending', 'processing', 'resolved', 'rejected'].includes(status)) {
                return res.status(400).json({ success: false, message: 'status không hợp lệ' });
            }
            where.status = status;
        }
        if (trading_id) {
            const tid = parsePositiveInt(trading_id);
            if (!tid) {
                return res.status(400).json({ success: false, message: 'trading_id không hợp lệ' });
            }
            where.trading_id = tid;
        }

        if (search) {
            if (/^\d+$/.test(search.trim())) {
                const n = parsePositiveInt(search.trim());
                where[Op.or] = [
                    { trading_id: n },
                    { reason: { [Op.like]: `%${search}%` } }
                ];
            } else {
                where.reason = { [Op.like]: `%${search}%` };
            }
        }

        const { count, rows } = await Complain.findAndCountAll({
            where,
            order: [['id', 'DESC']],
            include: [
                {
                    model: SellOrder,
                    include: [{
                        model: User,
                        attributes: ['id', 'full_name', 'email', 'phone']
                    }]
                },
                {
                    model: Trading,
                    include: [{
                        model: User,
                        attributes: ['id', 'full_name', 'email', 'phone']
                    }]
                },
                { model: ComplainHistory, separate: true, order: [['id', 'ASC']] }
            ],
            limit,
            offset,
            distinct: true
        });

        return res.status(200).json({
            success: true,
            complains: rows.map((c) => ({
                ...c.toJSON(),
                status_label: COMPLAIN_STATUS_LABELS[c.status] || c.status,
            })),
            pagination: {
                currentPage: page,
                totalPages: Math.ceil(count / limit),
                totalItems: count,
                itemsPerPage: limit
            }
        });
    } catch (error) {
        console.error('Get all complains error:', error);
        return res.status(500).json({ success: false, message: 'Internal server error' || 'Lỗi máy chủ' });
    }   
}


export const handleComplain = async (req, res) => {
    const t = await sequelize.transaction();
    try {
        
        const { sell_order_id, trading_id, seller_id } = req.body;
        const sellOrderId = parsePositiveInt(sell_order_id);
        const tradingId = parsePositiveInt(trading_id);
        const sellerId = parsePositiveInt(seller_id);
        if (!sellOrderId || !tradingId || !sellerId) {
            await t.rollback();
            return res.status(400).json({ success: false, message: 'Thiếu thông tin bắt buộc (sell_order_id, trading_id, seller_id)' });
        }
        const userId = sellerId;
        const sellOrder = await SellOrder.findOne({
            where: { id: sellOrderId, user_id: userId, status: 'waiting_for_confirmation' },
            transaction: t,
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
        const resolvedAt = nowVn();
        trading.confirmed_at = resolvedAt;
        trading.completed_at = resolvedAt;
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
        product.user_id = buyer.id;
        product.is_locked = false;
        await product.save({ transaction: t });
        await transferProductServices({
            productId: product.id,
            fromUserId: userId,
            toUserId: buyer.id,
            transaction: t,
        });
        const seller = await User.findByPk(userId, { attributes: ['id', 'full_name'], transaction: t });

        await User.increment('completed_trades_count', { by: 1, where: { id: [userId, buyer.id] }, transaction: t });

        const complainRow = await Complain.findOne({ where: { trading_id: trading.id }, transaction: t });
        const adminResolution = req.body.resolution
            ? String(req.body.resolution).trim()
            : 'Đã đối chiếu biên lai chuyển khoản của người mua. Xác nhận giao dịch hợp lệ, chuyển quyền sở hữu cây cho người mua.';
        const complainPrevStatus = complainRow?.status || null;
        if (complainRow) {
            complainRow.status = 'resolved';
            complainRow.resolution = adminResolution;
            complainRow.handled_by = req.user?.id || null;
            complainRow.handled_at = resolvedAt;
            complainRow.updated_at = resolvedAt;
            await complainRow.save({ transaction: t });
        }

        await t.commit();

        if (complainRow) {
            await logComplainHistory({
                complainId: complainRow.id,
                action: 'resolved',
                fromStatus: complainPrevStatus,
                toStatus: 'resolved',
                note: adminResolution,
                actorId: req.user?.id || null,
                actorRole: 'admin',
            });
        }

        try {
            sendSellerConfirmationNotification(product.name, buyer, seller?.full_name, sellOrder.price);
        } catch (notifyErr) {
            console.error('Complain seller confirmation notification error:', notifyErr);
        }
        return res.status(200).json({ success: true, message: 'Xác nhận đã nhận được tiền thành công' });
    }
    catch (error) {
        if (!t.finished) await t.rollback();
        console.error('Confirm received money error:', error);
        return res.status(500).json({ success: false, message: 'Lỗi server khi xác nhận đã nhận được tiền' });
    }
}
