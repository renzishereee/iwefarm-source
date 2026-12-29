import {
    SellOrder, SellListing, SellOrderPaymentMethod, Banking, User, Product,
    Cell, Beds, Garden, Trading, ProductService, Setting
} from "../models/index.js";
import { getDynamicPrice } from "../services/ProductFeeCalculator.js";
import { Favorite } from "../models/index.js";
import { sendAndPersistToUser } from "../helpers/notificationHelper.js";
import socketService from '../services/socketService.js'
import { Op, literal } from "sequelize";
import { sequelize } from "../config/database.js";
import TradingFloor from "../helpers/tradingFloor.js";
import { isPriceBandEnabled, validatePriceBand } from "../helpers/priceBand.js";
import TradingMatchEngine from "../services/TradingMatchEngine.js";
import { getTradingHoldMinutes } from "../helpers/tradingHold.js";
import { computeResalePrice } from "../services/ResalePriceService.js";
import { validateTaxTerms } from "../helpers/taxTerms.js";

const isHarvestedProduct = (product) =>
    product?.status === 'harvested' || product?.inventory_status === 'harvested';

const parsePositiveParamId = (value) => {
    const parsed = Number(value);
    return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
};

const parsePositiveNumber = (value) => {
    const parsed = Number(value);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
};

const parsePagination = (query, defaultLimit = 10) => {
    const parsedPage = parsePositiveParamId(query.page) || 1;
    const parsedLimit = Math.min(parsePositiveParamId(query.limit) || defaultLimit, 100);
    return {
        page: parsedPage,
        limit: parsedLimit,
        offset: (parsedPage - 1) * parsedLimit,
    };
};

const SELL_ORDER_STATUSES = ['active', 'banking_transfering', 'waiting_for_confirmation', 'completed', 'cancelled'];

const SELL_ORDER_EXPIRED_SQL = 'DATE_ADD(`SellOrder`.`created_at`, INTERVAL `SellOrder`.`trading_time` MINUTE) < NOW()';
export const expireOverdueSellOrders = async () => {
    try {
        const expired = await SellOrder.findAll({
            where: { status: 'active', remaining_quantity: { [Op.gt]: 0 }, [Op.and]: [literal(SELL_ORDER_EXPIRED_SQL)] },
            attributes: ['id', 'product_id'],
        });
        if (!expired.length) return 0;
        const ids = expired.map((s) => s.id);
        const pids = expired.map((s) => s.product_id).filter(Boolean);
        await SellOrder.update({ status: 'cancelled', updated_at: new Date() }, { where: { id: { [Op.in]: ids } } });
        if (pids.length) await Product.update({ is_locked: false, updated_at: new Date() }, { where: { id: { [Op.in]: pids } } });
        console.log(`[expireOverdueSellOrders] Đã huỷ ${ids.length} lệnh bán quá hạn (hết ngày), mở khóa ${pids.length} cây.`);
        return ids.length;
    } catch (e) {
        console.error('[expireOverdueSellOrders] lỗi:', e.message);
        return 0;
    }
};

const applyStatusFilter = (where, status) => {
    if (!status) return { valid: true };
    if (!SELL_ORDER_STATUSES.includes(status)) {
        return { valid: false };
    }
    where.status = status;
    return { valid: true };
};

const createSellOrderForOneProduct = async (req, res) => {
    const t = await sequelize.transaction();
    try {
        const taxTerms = await validateTaxTerms(req.body, t);
        if (taxTerms.error) {
            await t.rollback();
            return res.status(400).json({ success: false, message: taxTerms.error });
        }
        const { price, product_id, trading_time, payment_methods, banking_id = null } = req.body;

        if (!price || !product_id || !trading_time || !payment_methods || !Array.isArray(payment_methods)) {
            await t.rollback();
            return res.status(400).json({ success: false, message: 'Thiếu thông tin bắt buộc, trong đó payment_methods phải là một mảng' });
        }

        const parsedPrice = parsePositiveNumber(price);
        const parsedTradingTime = parsePositiveNumber(trading_time);
        const parsedProductId = parsePositiveParamId(product_id);
        if (!parsedPrice || !parsedTradingTime || !parsedProductId) {
            await t.rollback();
            return res.status(400).json({ success: false, message: 'Cây, thời gian giao dịch và giá phải hợp lệ' });
        }
        if (payment_methods.length === 0) {
            await t.rollback();
            return res.status(400).json({ success: false, message: 'Cần chọn ít nhất một phương thức thanh toán' });
        }
        if (payment_methods.some(pm => !['banking', 'point'].includes(pm))) {
            await t.rollback();
            return res.status(400).json({ success: false, message: 'Phương thức thanh toán không hợp lệ (chỉ chấp nhận banking và point)' });
        }
        if (payment_methods.find(pm => pm === 'banking')) {
            const parsedBankingId = parsePositiveParamId(banking_id);
            if (!parsedBankingId) {
                await t.rollback();
                return res.status(400).json({ success: false, message: 'Cần chọn banking_id cho phương thức banking' });
            }
            const banking = await Banking.findOne({ 
                where: { id: parsedBankingId, user_id: req.user.id },
                transaction: t 
            });
            if (!banking) {
                await t.rollback();
                return res.status(400).json({ success: false, message: 'Thông tin ngân hàng không tồn tại hoặc không thuộc về người dùng' });
            }
        }

        const product = await Product.findOne({ 
            where: { id: parsedProductId, user_id: req.user.id },
            transaction: t
        });
        if (!product) {
            await t.rollback();
            return res.status(400).json({ success: false, message: 'Cây trồng không tồn tại hoặc không thuộc về người dùng' });
        }
        if (!product.cell_id) {
            await t.rollback();
            return res.status(400).json({ success: false, message: 'Cây trồng chưa được chọn ô, không thể bán' });
        }
        if (isHarvestedProduct(product)) {
            await t.rollback();
            return res.status(400).json({ success: false, message: 'Cây đã thu hoạch, không thể giao dịch' });
        }
        if (product.is_locked) {
            await t.rollback();
            return res.status(400).json({ success: false, message: 'Cây trồng đang bị khóa (cây đang được bán)' });
        }
        if (product.is_disputed) {
            await t.rollback();
            return res.status(400).json({ success: false, message: 'Cây đang tranh chấp, không thể giao dịch' });
        }
        if (await isPriceBandEnabled(t)) {
            const band = await validatePriceBand({ price: parsedPrice, birthDate: product.birth_date });
            if (!band.ok) {
                await t.rollback();
                return res.status(400).json({ success: false, message: band.message });
            }
        }

        const pctAdjust = req.body.pct_adjust === undefined || req.body.pct_adjust === null || req.body.pct_adjust === ''
            ? null
            : Number(req.body.pct_adjust);
        if (pctAdjust !== null && !Number.isFinite(pctAdjust)) {
            await t.rollback();
            return res.status(400).json({ success: false, message: 'pct_adjust không hợp lệ' });
        }
        if (pctAdjust !== null && (pctAdjust < -10 || pctAdjust > 10)) {
            await t.rollback();
            return res.status(400).json({ success: false, message: 'Biên độ giá chỉ trong khoảng ±10% so giá niêm yết' });
        }

        const holdMinutes = await getTradingHoldMinutes(req.body.duration_days);
        const sellOrder = await SellOrder.create({
            price: parsedPrice,
            pct_adjust: pctAdjust,
            quantity: 1,
            remaining_quantity: 1,
            trading_time: holdMinutes
        }, { transaction: t });
        
        product.is_locked = true;
        await product.save({ transaction: t });
        
        const user = await User.findByPk(req.user.id, { transaction: t });
        await sellOrder.setUser(user, { transaction: t });
        await sellOrder.setProduct(product, { transaction: t });

        let paymentMethodsInfo = [];
        for (const pm of payment_methods) {
            const sellOrderPaymentMethod = await SellOrderPaymentMethod.create({
                sell_order_id: sellOrder.id,
                payment_method: pm,
                banking_id: pm === 'banking' ? parsePositiveParamId(banking_id) : null
            }, { transaction: t });
            paymentMethodsInfo.push(sellOrderPaymentMethod);
        }

        await t.commit();

        if (product.age != null) {
            try { await TradingMatchEngine.matchByAge(product.age); } catch (e) { console.error('automatch after sell error:', e.message); }
        }

        try {
            const createdSellOrder = await SellOrder.findByPk(sellOrder.id, {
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
            })

            if (createdSellOrder) {
                try {
                    socketService.io?.of('/trading')?.emit('newSellOrder', {
                        success: true,
                        data: createdSellOrder,
                        event: 'sell_order_created'
                    })
                    console.log(`Emitted newSellOrder (single-product): ID ${createdSellOrder.id}, price ${createdSellOrder.price}`)
                    
                    socketService.io?.of('/trading')?.to(`user_${req.user.id}`).emit('sellerSellOrderUpdated', {
                        success: true,
                        data: createdSellOrder,
                        event: 'seller_sell_order_created'
                    })
                    console.log(`Emitted sellerSellOrderUpdated (new) to seller ${req.user.id}: ID ${createdSellOrder.id}`)
                } catch (emitErr) {
                    console.error('Emit newSellOrder error:', emitErr)
                }
            }
        } catch (fetchErr) {
            console.error('Fetch created sellOrder for emit error:', fetchErr)
        }

        return res.status(201).json({
            success: true,
            message: 'Tạo lệnh bán thành công',
            data: {
                sellOrder,
                paymentMethodsInfo
            }
        });

    }
    catch (error) {
        if (!t.finished) await t.rollback();
        console.error('Create sell order error:', error);
        return res.status(500).json({ success: false, message: 'Lỗi server khi tạo lệnh bán' });
    }
}


export const createBulkListing = async (req, res) => {
    const bulkFlag = await Setting.findOne({ where: { key: 'bulk_listing_enabled' } }).catch(() => null);
    if (String(bulkFlag?.value || '').toLowerCase() !== 'true') {
        return res.status(403).json({
            success: false,
            message: 'Tính năng đăng bán hàng loạt đang tạm khóa để điều chỉnh. Vui lòng đăng bán từng cây.',
        });
    }
    const t = await sequelize.transaction();
    try {
        const taxTerms = await validateTaxTerms(req.body, t);
        if (taxTerms.error) {
            await t.rollback();
            return res.status(400).json({ success: false, message: taxTerms.error });
        }
        const userId = req.user.id;
        const tradingCheck = await TradingFloor.checkTradingPossibility(userId);
        if (!tradingCheck.success) { await t.rollback(); return res.status(400).json(tradingCheck); }

        const { product_ids, pct_adjust, banking_id, note, contact_phone, contact_zalo, contact_telegram, contact_time } = req.body;
        const tradingTime = await getTradingHoldMinutes(req.body.duration_days);

        if (!Array.isArray(product_ids) || product_ids.length === 0) {
            await t.rollback(); return res.status(400).json({ success: false, message: 'Chọn ít nhất 1 cây để đăng bán' });
        }
        const pct = Number(pct_adjust);
        if (!Number.isFinite(pct) || Math.abs(pct) < 0.1 || pct < -50 || pct > 50) {
            await t.rollback(); return res.status(400).json({ success: false, message: 'Điều chỉnh giá phải trong khoảng ±0,1% đến ±50%' });
        }
        const parsedBankingId = parsePositiveParamId(banking_id);
        if (!parsedBankingId) {
            await t.rollback(); return res.status(400).json({ success: false, message: 'Chọn tài khoản ngân hàng nhận tiền' });
        }
        const banking = await Banking.findOne({ where: { id: parsedBankingId, user_id: userId }, transaction: t });
        if (!banking) {
            await t.rollback(); return res.status(400).json({ success: false, message: 'Tài khoản ngân hàng không tồn tại hoặc không thuộc về bạn' });
        }

        const listing = await SellListing.create({
            user_id: userId,
            pct_adjust: pct,
            note: note?.toString().trim() || null,
            contact_phone: contact_phone?.toString().trim() || null,
            contact_zalo: contact_zalo?.toString().trim() || null,
            contact_telegram: contact_telegram?.toString().trim() || null,
            contact_time: contact_time?.toString().trim() || null,
            status: 'active',
        }, { transaction: t });

        const created = [];
        const skipped = [];
        for (const pid of product_ids) {
            const parsedPid = parsePositiveParamId(pid);
            if (!parsedPid) { skipped.push({ id: pid, reason: 'ID không hợp lệ' }); continue; }
            const product = await Product.findOne({ where: { id: parsedPid, user_id: userId }, transaction: t });
            if (!product) { skipped.push({ id: pid, reason: 'Không thuộc về bạn' }); continue; }
            if (!product.cell_id) { skipped.push({ id: pid, reason: 'Chưa chọn ô' }); continue; }
            if (isHarvestedProduct(product)) { skipped.push({ id: pid, reason: 'Đã thu hoạch' }); continue; }
            if (product.is_locked) { skipped.push({ id: pid, reason: 'Đang khoá/đang bán' }); continue; }
            if (product.is_disputed) { skipped.push({ id: pid, reason: 'Đang tranh chấp' }); continue; }
            const dp = await getDynamicPrice(product.birth_date);
            const base = Number(dp?.basePrice) || 0;
            if (!(base > 0)) { skipped.push({ id: pid, reason: 'Chưa có giá niêm yết' }); continue; }
            const price = Math.round(base * (1 + pct / 100));

            const so = await SellOrder.create({
                price, pct_adjust: pct, quantity: 1, remaining_quantity: 1,
                trading_time: tradingTime, status: 'active', user_id: userId, listing_id: listing.id,
            }, { transaction: t });
            await so.setProduct(product, { transaction: t });
            await SellOrderPaymentMethod.create({ sell_order_id: so.id, payment_method: 'banking', banking_id: parsedBankingId }, { transaction: t });
            product.is_locked = true;
            await product.save({ transaction: t });
            created.push({ sell_order_id: so.id, product_id: product.id, base_price: base, price });
        }

        if (created.length === 0) {
            await t.rollback();
            return res.status(400).json({ success: false, message: 'Không có cây hợp lệ để đăng bán', skipped });
        }
        await t.commit();

        (async () => {
            try {
                const followers = await Favorite.findAll({ where: { target_type: 'seller', target_id: userId }, attributes: ['user_id'] });
                const seller = await User.findByPk(userId, { attributes: ['full_name'] });
                for (const f of followers) {
                    sendAndPersistToUser(f.user_id, {
                        title: 'Người bán bạn theo dõi vừa đăng cây mới',
                        body: `${seller?.full_name || 'Người bán'} vừa đăng bán ${created.length} cây trên sàn`,
                        data: { type: 'OTHER', kind: 'new_listing_from_followed', listing_id: listing.id, seller_id: userId },
                        action_url: '/trading-floor',
                    });
                }
            } catch (e) { console.error('notify followers error:', e.message); }
        })();

        return res.status(201).json({
            success: true,
            message: `Đã đăng bán ${created.length} cây${skipped.length ? `, bỏ qua ${skipped.length} cây` : ''}`,
            data: { listing_id: listing.id, pct_adjust: pct, created, skipped },
        });
    } catch (error) {
        if (!t.finished) await t.rollback();
        console.error('Create bulk listing error:', error);
        return res.status(500).json({ success: false, message: 'Lỗi server khi đăng bán hàng loạt' });
    }
};

export const createSellOrder = async (req, res) => {
    try {
        const tradingCheck = await TradingFloor.checkTradingPossibility(req.user.id);
        if (!tradingCheck.success) {
            return res.status(400).json(tradingCheck);
        }

        if (req.body.product_id) {
            return await createSellOrderForOneProduct(req, res);
        }

        const { price, quantity, trading_time, payment_methods, banking_id = null } = req.body;

        if (!price || !quantity || !trading_time || !payment_methods || !Array.isArray(payment_methods)) {
            return res.status(400).json({ success: false, message: 'Thiếu thông tin bắt buộc, trong đó payment_methods phải là một mảng' });
        }

        const parsedPrice = parsePositiveNumber(price);
        const parsedQuantity = parsePositiveNumber(quantity);
        const parsedTradingTime = parsePositiveNumber(trading_time);
        if (!parsedQuantity || !parsedTradingTime || !parsedPrice) {
            return res.status(400).json({ success: false, message: 'Số lượng, thời gian giao dịch và giá phải lớn hơn 0' });
        }
        if (payment_methods.length === 0) {
            return res.status(400).json({ success: false, message: 'Cần chọn ít nhất một phương thức thanh toán' });
        }
        if (payment_methods.some(pm => !['banking', 'point'].includes(pm))) {
            return res.status(400).json({ success: false, message: 'Phương thức thanh toán không hợp lệ (chỉ chấp nhận banking và point)' });
        }
        let parsedBankingId = null;
        if (payment_methods.includes('banking')) {
            parsedBankingId = parsePositiveParamId(banking_id);
            if (!parsedBankingId) {
                return res.status(400).json({ success: false, message: 'Cần chọn banking_id cho phương thức banking' });
            }
            const banking = await Banking.findOne({ where: { id: parsedBankingId, user_id: req.user.id } });
            if (!banking) {
                return res.status(400).json({ success: false, message: 'Thông tin ngân hàng không tồn tại hoặc không thuộc về người dùng' });
            }
        }
        const { name, age, status, birth_date } = req.body;
        if (!name || age === undefined || status === undefined || birth_date === undefined) {
            return res.status(400).json({ success: false, message: 'Thiếu thông tin cây trồng (name, age, status, birth_date)' });
        }

        const quantityCheck = await TradingFloor.checkSellQuantity(req.user.id, parsedQuantity, name, age, status, birth_date);
        if (!quantityCheck.success) {
            return res.status(400).json(quantityCheck);
        }

        const taxTerms = await validateTaxTerms(req.body);
        if (taxTerms.error) {
            return res.status(400).json({ success: false, message: taxTerms.error });
        }
        const holdMinutes = await getTradingHoldMinutes(req.body.duration_days);
        const sellOrder = await SellOrder.create({
            price: parsedPrice,
            quantity: parsedQuantity,
            remaining_quantity: parsedQuantity,
            trading_time: holdMinutes
        });
        const user = await User.findByPk(req.user.id);
        await sellOrder.setUser(user);

        let paymentMethodsInfo = [];
        for (const pm of payment_methods) {
            const sellOrderPaymentMethod = await SellOrderPaymentMethod.create({
                sell_order_id: sellOrder.id,
                payment_method: pm,
                banking_id: pm === 'banking' ? parsedBankingId : null
            });
            paymentMethodsInfo.push(sellOrderPaymentMethod);
        }

        try {
            const createdSellOrder = await SellOrder.findByPk(sellOrder.id, {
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
            })

            if (createdSellOrder) {
                try {
                    socketService.io?.of('/trading')?.emit('newSellOrder', {
                        success: true,
                        data: createdSellOrder,
                        event: 'sell_order_created'
                    })
                    console.log(`Emitted newSellOrder (bulk): ID ${createdSellOrder.id}, price ${createdSellOrder.price}`)
                    
                    socketService.io?.of('/trading')?.to(`user_${req.user.id}`).emit('sellerSellOrderUpdated', {
                        success: true,
                        data: createdSellOrder,
                        event: 'seller_sell_order_created'
                    })
                    console.log(`Emitted sellerSellOrderUpdated (new bulk) to seller ${req.user.id}: ID ${createdSellOrder.id}`)
                } catch (emitErr) {
                    console.error('Emit newSellOrder error:', emitErr)
                }
            }
        } catch (fetchErr) {
            console.error('Fetch created sellOrder for emit error:', fetchErr)
        }

        res.status(201).json({
            success: true,
            message: 'Tạo lệnh bán thành công',
            data: {
                sellOrder,
                paymentMethodsInfo
            }
        });
    }
    catch (error) {
        console.error('Create sell order error:', error);
        res.status(500).json({ success: false, message: 'Lỗi server khi tạo lệnh bán' });
    }
};

export const getResalePriceQuote = async (req, res) => {
    try {
        const productId = parsePositiveParamId(req.query.product_id);
        if (!productId) {
            return res.status(400).json({ success: false, message: 'product_id không hợp lệ' });
        }
        const product = await Product.findOne({
            where: { id: productId, user_id: req.user.id },
            attributes: ['id', 'birth_date'],
        });
        if (!product) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy cây thuộc tài khoản của bạn' });
        }
        const quote = await computeResalePrice(product);
        return res.json({
            success: true,
            data: {
                ...quote,
                band_pct: 10,
                min_price: Math.round(quote.suggested_price * 0.9),
                max_price: Math.round(quote.suggested_price * 1.1),
            },
        });
    } catch (error) {
        console.error('Get resale price quote error:', error);
        return res.status(500).json({ success: false, message: 'Lỗi server khi tính giá bán lại' });
    }
};

export const getProductQuantity = async (req, res) => {
    const userId = req.user.id;
    try {
        const plantQuantities = await TradingFloor.getUserPlantQuantities(userId);
        res.status(200).json({ success: true, data: plantQuantities });
    } catch (error) {
        console.error('Get user plants error:', error);
        res.status(500).json({ success: false, message: 'Lỗi server khi lấy thông tin cây trồng của người dùng' });
    }
};


export const getSellOrdersForBuyer = async (req, res) => {
    try {
        await expireOverdueSellOrders();
        const { page, limit, offset } = parsePagination(req.query, 10);
        const q = req.query;
        const where = {
            remaining_quantity: { [Op.gt]: 0 },
            user_id: { [Op.ne]: req.user.id },
            status: 'active'
        };

        const andConds = [];
        const priceMin = parsePositiveNumber(q.price_min);
        const priceMax = parsePositiveNumber(q.price_max);
        if (priceMin || priceMax) {
            where.price = {};
            if (priceMin) where.price[Op.gte] = priceMin;
            if (priceMax) where.price[Op.lte] = priceMax;
        }
        if (q.adjust_dir === 'down') where.pct_adjust = { [Op.lt]: 0 };
        else if (q.adjust_dir === 'up') where.pct_adjust = { [Op.gt]: 0 };
        const adjMin = q.adjust_min != null && q.adjust_min !== '' ? Math.abs(Number(q.adjust_min)) : null;
        const adjMax = q.adjust_max != null && q.adjust_max !== '' ? Math.abs(Number(q.adjust_max)) : null;
        if (adjMin != null && Number.isFinite(adjMin)) andConds.push(sequelize.where(sequelize.fn('ABS', sequelize.col('SellOrder.pct_adjust')), { [Op.gte]: adjMin }));
        if (adjMax != null && Number.isFinite(adjMax)) andConds.push(sequelize.where(sequelize.fn('ABS', sequelize.col('SellOrder.pct_adjust')), { [Op.lte]: adjMax }));
        if (andConds.length) where[Op.and] = andConds;

        const age = parsePositiveParamId(q.age);
        const gardenId = parsePositiveParamId(q.garden_id);
        const productWhere = {};
        if (age) productWhere.age = age;
        const productFiltered = Object.keys(productWhere).length > 0 || !!gardenId;

        const sortMap = {
            price_asc: [['price', 'ASC'], ['id', 'DESC']],
            price_desc: [['price', 'DESC'], ['id', 'DESC']],
            newest: [['created_at', 'DESC'], ['id', 'DESC']],
            discount: [[sequelize.literal('CASE WHEN pct_adjust < 0 THEN 0 ELSE 1 END'), 'ASC'], ['pct_adjust', 'ASC'], ['id', 'DESC']],
            popular: [[User, 'completed_trades_count', 'DESC'], ['id', 'DESC']],
        };
        const order = sortMap[q.sort] || sortMap.price_asc;

        const { count, rows } = await SellOrder.findAndCountAll({
            where,
            limit,
            offset,
            order,
            distinct: true,
            col: 'id',
            subQuery: false,
            include: [
                {
                    model: SellOrderPaymentMethod,
                    attributes: ['id', 'payment_method'],
                },
                {
                    model: SellListing,
                    attributes: ['id', 'note', 'contact_phone', 'contact_zalo', 'contact_telegram', 'contact_time'],
                    required: false,
                },
                {
                    model: User,
                    attributes: ['id', 'full_name', 'completed_trades_count', 'seller_verified_type', 'rating_avg', 'rating_count'],
                    required: true,
                    where: { is_active: true }
                },
                {
                    model: Product,
                    attributes: ['id', 'code', 'name', 'name_en', 'age', 'status', 'birth_date', 'images', 'view_count', 'favorite_count'],
                    required: productFiltered || undefined,
                    where: Object.keys(productWhere).length ? productWhere : undefined,
                    include: [
                        {
                            model: Cell,
                            attributes: ['id', 'number'],
                            required: !!gardenId,
                            include: [
                                {
                                    model: Beds,
                                    attributes: ['id', 'name'],
                                    required: !!gardenId,
                                    include: [
                                        {
                                            model: Garden,
                                            attributes: ['id', 'name', 'location'],
                                            required: !!gardenId,
                                            where: gardenId ? { id: gardenId } : undefined,
                                        }
                                    ]
                                }
                            ]
                        }
                    ],
                }
            ]
        });
        const exactlyTotal = typeof count === 'number' ? count : (Array.isArray(count) ? count.length : 0);
        const plainRows = rows.map((r) => r.toJSON());
        const productIds = plainRows.map((r) => r.Product?.id).filter(Boolean);
        if (productIds.length) {
            const services = await ProductService.findAll({
                where: { product_id: { [Op.in]: productIds }, status: { [Op.in]: ['active', 'extended'] } },
                attributes: ['product_id', 'service_type', 'end_date', 'years_paid', 'amount_paid', 'status'],
                order: [['end_date', 'ASC']],
            });
            const careMap = {};
            const svcMap = {};
            for (const s of services) {
                if (careMap[s.product_id] === undefined) careMap[s.product_id] = s.end_date;
                const key = `${s.product_id}:${s.service_type}`;
                if (svcMap[key] === undefined) svcMap[key] = { end_date: s.end_date, years_paid: s.years_paid, amount_paid: s.amount_paid, status: s.status };
            }
            plainRows.forEach((r) => {
                if (r.Product) {
                    r.Product.care_renewal_date = careMap[r.Product.id] ?? null;
                    r.Product.care_service = svcMap[`${r.Product.id}:care`] ?? null;
                    r.Product.insurance_service = svcMap[`${r.Product.id}:insurance`] ?? null;
                }
            });
        }
        plainRows.forEach((r) => {
            const pct = r.pct_adjust != null ? Number(r.pct_adjust) : null;
            r.base_price = pct != null ? Math.round(Number(r.price) / (1 + pct / 100)) : Number(r.price);
            const badges = [];
            const n = Number(r.User?.completed_trades_count) || 0;
            if (n >= 1000) badges.push('trades_1000');
            else if (n >= 500) badges.push('trades_500');
            else if (n >= 100) badges.push('trades_100');
            if (r.User?.seller_verified_type === 'garden') badges.push('verified_garden');
            else if (r.User?.seller_verified_type === 'investor') badges.push('verified_investor');
            const ratingAvg = r.User?.rating_avg != null ? Number(r.User.rating_avg) : null;
            const ratingCount = Number(r.User?.rating_count) || 0;
            if (n >= 10 && ratingAvg != null && ratingAvg >= 4.5 && ratingCount >= 5) badges.push('reputable');
            if (pct != null && pct < 0) badges.push(pct <= -20 ? 'big_discount' : 'discount');
            r.badges = badges;
        });
        return res.json({
            success: true,
            data: plainRows,
            pagination: {
                currentPage: page,
                totalPages: Math.ceil(exactlyTotal / limit),
                totalItems: exactlyTotal,
                itemsPerPage: limit
            }
        });
    }
    catch (error) {
        console.error('Get sell orders for buyer error:', error);
        return res.status(500).json({ success: false, message: 'Lỗi server khi lấy lệnh bán' });
    }
};


export const getSellOrderDetailForBuyer = async (req, res) => {
    try {
        const sellOrderId = parsePositiveParamId(req.params.id);
        if (!sellOrderId) {
            return res.status(400).json({ success: false, message: 'ID lệnh bán không hợp lệ' });
        }

        const sellOrder = await SellOrder.findOne({
            where: {
                id: sellOrderId,
                remaining_quantity: { [Op.gt]: 0 },
                user_id: { [Op.ne]: req.user.id },
                status: 'active'
            },
            include: [
                {
                    model: SellOrderPaymentMethod,
                    attributes: ['id', 'payment_method'],
                },
                {
                    model: SellListing,
                    attributes: ['id', 'note', 'contact_phone', 'contact_zalo', 'contact_telegram', 'contact_time'],
                    required: false,
                },
                {
                    model: User,
                    attributes: ['id', 'full_name'],
                    required: true,
                    where: { is_active: true }
                },
                {
                    model: Product,
                    attributes: ['id', 'code', 'name', 'name_en', 'age', 'status', 'birth_date', 'images'],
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
                                            attributes: ['id', 'name', 'location'],
                                        }
                                    ]
                                }
                            ]
                        },
                        {
                            model: ProductService,
                            attributes: ['service_type', 'start_date', 'end_date', 'years_paid', 'amount_paid', 'status']
                        }
                    ],
                }
            ]
        });
        if (!sellOrder) {
            return res.status(404).json({ success: false, message: 'Lệnh bán không tồn tại hoặc đã hết hàng' });
        }
        const plain = sellOrder.toJSON();
        const svcs = (plain.Product?.ProductServices || [])
            .filter((s) => ['active', 'extended'].includes(s.status))
            .sort((a, b) => new Date(a.end_date) - new Date(b.end_date));
        if (plain.Product) {
            plain.Product.care_renewal_date = svcs[0]?.end_date ?? null;
            plain.Product.care_service = svcs.find((s) => s.service_type === 'care') ?? null;
            plain.Product.insurance_service = svcs.find((s) => s.service_type === 'insurance') ?? null;
        }
        return res.json({ success: true, data: plain });
    } catch (error) {
        console.error('Get sell order detail for buyer error:', error);
        return res.status(500).json({ success: false, message: 'Lỗi server khi lấy chi tiết lệnh bán' });
    }
};

export const getSellOrderDetailForSeller = async (req, res) => {
    try {
        const sellOrderId = parsePositiveParamId(req.params.id);
        if (!sellOrderId) {
            return res.status(400).json({ success: false, message: 'ID lệnh bán không hợp lệ' });
        }

        const sellOrder = await SellOrder.findOne({
            where: {
                id: sellOrderId,
                user_id: req.user.id
            },
            include: [
                {
                    model: SellOrderPaymentMethod,
                    attributes: ['id', 'payment_method'],
                },
                {
                    model: SellListing,
                    attributes: ['id', 'note', 'contact_phone', 'contact_zalo', 'contact_telegram', 'contact_time'],
                    required: false,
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
                                            attributes: ['id', 'name', 'location'],
                                        }
                                    ]
                                }
                            ]
                        },
                        {
                            model: ProductService,
                            attributes: ['service_type', 'start_date', 'end_date', 'status']
                        }
                    ],
                },
                {
                    model: Trading
                }
            ]
        });
        if (!sellOrder) {
            return res.status(404).json({ success: false, message: 'Lệnh bán không tồn tại' });
        }
        return res.json({ success: true, data: sellOrder });
    } catch (error) {   
        console.error('Get sell order detail for seller error:', error);
        return res.status(500).json({ success: false, message: 'Lỗi server khi lấy chi tiết lệnh bán' });
    }
};


export const getSellOrdersForSeller = async (req, res) => {
    try {
        await expireOverdueSellOrders();
        const { status } = req.query;
        const { page, limit, offset } = parsePagination(req.query, 10);
        const where = { user_id: req.user.id };
        const statusFilter = applyStatusFilter(where, status);
        if (!statusFilter.valid) {
            return res.status(400).json({ success: false, message: 'Trạng thái lệnh bán không hợp lệ' });
        }
        const { count, rows } = await SellOrder.findAndCountAll({
            where,
            limit,
            offset,
            order: [
                [literal("CASE WHEN `SellOrder`.`status` = 'waiting_for_confirmation' THEN 1 WHEN `SellOrder`.`status` = 'banking_transfering' THEN 2 WHEN `SellOrder`.`status` = 'active' THEN 3 ELSE 4 END"), 'ASC'],
                ['updated_at', 'DESC']
            ],
            include: [
                {
                    model: SellOrderPaymentMethod,
                    attributes: ['id', 'payment_method'],
                },
                {
                    model: SellListing,
                    attributes: ['id', 'note', 'contact_phone', 'contact_zalo', 'contact_telegram', 'contact_time'],
                    required: false,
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
                                            attributes: ['id', 'name', 'location'],
                                        }
                                    ]
                                }
                            ]
                        },
                        {
                            model: ProductService,
                            attributes: ['service_type', 'start_date', 'end_date', 'status']
                        }
                    ],
                }
            ]
        });
        const exactlyTotal = await SellOrder.count({ where });
        return res.json({
            success: true,
            data: rows,
            pagination: {
                currentPage: page,
                totalPages: Math.ceil(exactlyTotal / limit),
                totalItems: exactlyTotal,
                itemsPerPage: limit
            }
        });
    }
    catch (error) {
        console.error('Get sell orders for seller error:', error);
        return res.status(500).json({ success: false, message: 'Lỗi server khi lấy lệnh bán' });
    }
};


export const cancelSellOrder = async (req, res) => {
    let transaction = null;
    try {
        const sellOrderId = parsePositiveParamId(req.params.id);
        if (!sellOrderId) {
            return res.status(400).json({ success: false, message: 'ID lệnh bán không hợp lệ' });
        }

        transaction = await sequelize.transaction();

        const sellOrder = await SellOrder.findOne({
            where: { id: sellOrderId, user_id: req.user.id, status: 'active' },
            include: [{ model: Product }],
            transaction,
            lock: transaction.LOCK.UPDATE,
        });

        if (!sellOrder) {
            await transaction.rollback();
            transaction = null;
            return res.status(404).json({ success: false, message: 'Lệnh bán không tồn tại hoặc không ở trạng thái Đang mở bán' });
        }

        sellOrder.status = 'cancelled';
        await sellOrder.save({ transaction });
        if (sellOrder.Product) {
            sellOrder.Product.is_locked = false;
            await sellOrder.Product.save({ transaction });
            console.log(`Product unlocked: ${sellOrder.Product.id}`);
        }

        await transaction.commit();
        transaction = null;

        try {
            socketService.io?.of('/trading')?.emit('sellOrderRemoved', {
                success: true,
                id: sellOrder.id,
                event: 'sell_order_cancelled'
            });
            console.log(`Emitted sellOrderRemoved (cancelled): ID ${sellOrder.id}`);
        } catch (emitErr) {
            console.error('Emit sellOrderRemoved error:', emitErr);
        }

        try {
            const sellOrderWithRelations = await SellOrder.findByPk(sellOrder.id, {
                include: [
                    { 
                        model: SellOrderPaymentMethod, 
                        attributes: ['id', 'payment_method']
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
                                                attributes: ['id', 'name', 'location'],
                                            }
                                        ]
                                    }
                                ]
                            }
                        ]
                    }
                ]
            });

            if (sellOrderWithRelations) {
                socketService.io?.of('/trading')?.to(`user_${req.user.id}`).emit('sellerSellOrderUpdated', {
                    success: true,
                    data: sellOrderWithRelations,
                    event: 'seller_sell_order_cancelled'
                });
                console.log(`Emitted sellerSellOrderUpdated (cancelled) to seller ${req.user.id}: ID ${sellOrder.id}`);
            }
        } catch (sellerEmitErr) {
            console.error('Emit sellerSellOrderUpdated error:', sellerEmitErr);
        }

        return res.json({ success: true, message: 'Hủy lệnh bán thành công' });
    } catch (error) {
        if (transaction && !transaction.finished) await transaction.rollback();
        console.error('Cancel sell order error:', error);
        return res.status(500).json({ success: false, message: 'Lỗi server khi hủy lệnh bán' });
    }
};


export const getAllSellOrders = async (req, res) => {
    try {
        const { status, user_id, search } = req.query;
        const { page, limit, offset } = parsePagination(req.query, 10);
        const where = {};
        const statusFilter = applyStatusFilter(where, status);
        if (!statusFilter.valid) {
            return res.status(400).json({ success: false, message: 'Trạng thái lệnh bán không hợp lệ' });
        }
        if (user_id) {
            const parsedUserId = parsePositiveParamId(user_id);
            if (!parsedUserId) {
                return res.status(400).json({ success: false, message: 'user_id không hợp lệ' });
            }
            where.user_id = parsedUserId;
        }
        if (search) {
            where[Op.or] = [
                { id: { [Op.like]: `%${search}%` } },
                { '$Product.name$': { [Op.like]: `%${search}%` } },
                { '$User.full_name$': { [Op.like]: `%${search}%` } },
                { '$User.email$': { [Op.like]: `%${search}%` } },
                { '$User.phone$': { [Op.like]: `%${search}%` } },
            ];
        }
        const includes = [
            {
                model: User,
                attributes: ['id', 'full_name', 'email', 'phone'],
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
                                        attributes: ['id', 'name', 'location'],
                                    }
                                ]
                            }
                        ]
                    }
                ],
            },
            {
                model: SellOrderPaymentMethod,
                attributes: ['id', 'payment_method'],
                include: [
                    {
                        model: Banking,
                        attributes: ['id', 'account_name', 'account_number', 'bank_name'],
                    }
                ]
            },
            {
                model: Trading,
                include: [
                    {
                        model: User,
                        attributes: ['id', 'full_name', 'email', 'phone'],
                    }
                ]
            }
        ];

        const { count, rows } = await SellOrder.findAndCountAll({
            where,
            limit,
            offset,
            subQuery: false,
            order: [['created_at', 'DESC']],
            include: includes
        });

        const exactlyTotal = await SellOrder.count({ where, include: includes, distinct: true });
        return res.json({
            success: true,
            data: rows,
            pagination: {
                currentPage: page,
                totalPages: Math.ceil(exactlyTotal / limit),
                totalItems: exactlyTotal,
                itemsPerPage: limit
            }
        });
    }
    catch (error) {
        console.error('Get all sell orders error:', error);
        return res.status(500).json({ success: false, message: 'Lỗi server khi lấy lệnh bán' });
    }
};
