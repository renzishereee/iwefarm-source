import { Op } from 'sequelize';
import { sequelize } from '../config/database.js';
import { Complain, Favorite, Product, SellOrder, User, Trading, TradingReview } from '../models/index.js';
import { refreshUserRatingCache, getReputation, buyerIdOf } from '../services/TradingReputationService.js';

const parseId = (v) => { const n = Number.parseInt(v, 10); return Number.isNaN(n) || n <= 0 ? null : n; };

export const toggleFavorite = async (req, res) => {
    try {
        const userId = req.user.id;
        const targetType = req.body.target_type;
        const targetId = parseId(req.body.target_id);
        if (!['product', 'seller'].includes(targetType) || !targetId) {
            return res.status(400).json({ success: false, message: 'Tham số không hợp lệ' });
        }
        const existing = await Favorite.findOne({ where: { user_id: userId, target_type: targetType, target_id: targetId } });
        let favorited;
        if (existing) {
            await existing.destroy();
            favorited = false;
            if (targetType === 'product') await Product.increment('favorite_count', { by: -1, where: { id: targetId, favorite_count: { [Op.gt]: 0 } } });
        } else {
            await Favorite.create({ user_id: userId, target_type: targetType, target_id: targetId });
            favorited = true;
            if (targetType === 'product') await Product.increment('favorite_count', { by: 1, where: { id: targetId } });
        }
        return res.json({ success: true, favorited });
    } catch (error) {
        console.error('toggleFavorite error:', error);
        return res.status(500).json({ success: false, message: 'Lỗi server khi cập nhật yêu thích' });
    }
};

export const listFavorites = async (req, res) => {
    try {
        const userId = req.user.id;
        const type = ['product', 'seller'].includes(req.query.type) ? req.query.type : 'product';
        const favs = await Favorite.findAll({ where: { user_id: userId, target_type: type }, order: [['id', 'DESC']] });
        const ids = favs.map((f) => Number(f.target_id));
        if (!ids.length) return res.json({ success: true, data: [] });

        if (type === 'product') {
            const products = await Product.findAll({
                where: { id: { [Op.in]: ids } },
                attributes: ['id', 'code', 'name', 'name_en', 'age', 'images', 'favorite_count'],
                include: [{ model: SellOrder, attributes: ['id', 'price', 'pct_adjust', 'status'], required: false }],
            });
            return res.json({ success: true, data: products });
        }
        const sellers = await User.findAll({
            where: { id: { [Op.in]: ids } },
            attributes: ['id', 'full_name', 'completed_trades_count', 'seller_verified_type', 'rating_avg', 'rating_count'],
        });
        return res.json({ success: true, data: sellers });
    } catch (error) {
        console.error('listFavorites error:', error);
        return res.status(500).json({ success: false, message: 'Lỗi server khi lấy danh sách yêu thích' });
    }
};

export const listFavoriteIds = async (req, res) => {
    try {
        const userId = req.user.id;
        const type = ['product', 'seller'].includes(req.query.type) ? req.query.type : 'product';
        const favs = await Favorite.findAll({ where: { user_id: userId, target_type: type }, attributes: ['target_id'] });
        return res.json({ success: true, data: favs.map((f) => Number(f.target_id)) });
    } catch (error) {
        return res.status(500).json({ success: false, message: 'Lỗi server' });
    }
};

export const createReview = async (req, res) => {
    try {
        const userId = Number(req.user.id);
        const tradingId = parseId(req.body.trading_id);
        const rating = parseId(req.body.rating);
        const comment = req.body.comment ? String(req.body.comment).trim() : null;
        if (!tradingId || !rating || rating < 1 || rating > 5) {
            return res.status(400).json({ success: false, message: 'Thiếu trading_id hoặc số sao (1-5) không hợp lệ' });
        }
        const trading = await Trading.findByPk(tradingId, {
            include: [
                { model: SellOrder, attributes: ['id', 'user_id'] },
                { model: User, attributes: ['id'] },
            ],
        });
        if (!trading) return res.status(404).json({ success: false, message: 'Giao dịch không tồn tại' });

        const buyerId = buyerIdOf(trading);
        const sellerId = Number(trading.SellOrder?.user_id || 0);
        if (!buyerId || !sellerId) {
            return res.status(400).json({ success: false, message: 'Không xác định được người mua/người bán của giao dịch' });
        }
        if (![buyerId, sellerId].includes(userId)) {
            return res.status(403).json({ success: false, message: 'Bạn không tham gia giao dịch này' });
        }

        const hasComplain = await Complain.findOne({ where: { trading_id: tradingId }, attributes: ['id'] });
        const finished = ['completed', 'cancelled'].includes(trading.status);
        if (!finished && !hasComplain) {
            return res.status(400).json({
                success: false,
                message: 'Chỉ đánh giá khi giao dịch đã hoàn tất, đã hủy hoặc đang có khiếu nại',
            });
        }

        const isBuyer = userId === buyerId;
        const revieweeId = isBuyer ? sellerId : buyerId;
        const direction = isBuyer ? 'buyer_to_seller' : 'seller_to_buyer';

        const dup = await TradingReview.findOne({ where: { trading_id: tradingId, reviewer_id: userId } });
        if (dup) return res.status(409).json({ success: false, message: 'Bạn đã đánh giá giao dịch này' });

        await TradingReview.create({
            trading_id: tradingId,
            reviewer_id: userId,
            seller_id: sellerId,
            reviewee_id: revieweeId,
            direction,
            rating,
            comment,
        });

        const cache = await refreshUserRatingCache(revieweeId);
        return res.status(201).json({
            success: true,
            message: isBuyer ? 'Đã gửi đánh giá người bán' : 'Đã gửi đánh giá người mua',
            data: { ...cache, direction, reviewee_id: revieweeId },
        });
    } catch (error) {
        console.error('createReview error:', error);
        return res.status(500).json({ success: false, message: 'Lỗi server khi gửi đánh giá' });
    }
};

export const getSellerReviews = async (req, res) => {
    try {
        const sellerId = parseId(req.query.seller_id) || parseId(req.query.user_id);
        if (!sellerId) return res.status(400).json({ success: false, message: 'Thiếu seller_id' });
        const reputation = await getReputation(sellerId);
        if (!reputation) return res.status(404).json({ success: false, message: 'Không tìm thấy người dùng' });
        const seller = await User.findByPk(sellerId, { attributes: ['id', 'full_name', 'rating_avg', 'rating_count', 'completed_trades_count', 'seller_verified_type'] });
        return res.json({
            success: true,
            data: {
                seller,
                reviews: reputation.reviews,
                rating: reputation.rating,
                trades: reputation.trades,
            },
        });
    } catch (error) {
        console.error('getSellerReviews error:', error);
        return res.status(500).json({ success: false, message: 'Lỗi server khi lấy đánh giá' });
    }
};

export const setSellerVerified = async (req, res) => {
    try {
        const targetId = parseId(req.body.user_id);
        const type = req.body.seller_verified_type;
        if (!targetId || !['none', 'garden', 'investor'].includes(type)) {
            return res.status(400).json({ success: false, message: 'Tham số không hợp lệ (user_id, seller_verified_type: none|garden|investor)' });
        }
        const [n] = await User.update({ seller_verified_type: type }, { where: { id: targetId } });
        if (!n) return res.status(404).json({ success: false, message: 'Không tìm thấy người dùng' });
        return res.json({ success: true, message: 'Đã cập nhật xác thực người bán' });
    } catch (error) {
        console.error('setSellerVerified error:', error);
        return res.status(500).json({ success: false, message: 'Lỗi server khi cập nhật xác thực' });
    }
};
