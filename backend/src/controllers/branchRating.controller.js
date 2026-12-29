import { sequelize } from '../config/database.js';
import { Booking, Branch, BranchRating, User } from '../models/index.js';

const id = (value) => {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
};

export const createBranchRating = async (req, res) => {
  const transaction = await sequelize.transaction();
  try {
    const bookingId = id(req.body.booking_id);
    const rating = Number(req.body.rating);
    if (!bookingId || !Number.isInteger(rating) || rating < 1 || rating > 5) {
      await transaction.rollback();
      return res.status(400).json({ success: false, message: 'Booking hoặc số sao không hợp lệ' });
    }
    const booking = await Booking.findOne({
      where: { id: bookingId, user_id: req.user.id, status: 'completed' },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!booking) {
      await transaction.rollback();
      return res.status(403).json({ success: false, message: 'Chỉ người đã hoàn tất booking mới được đánh giá' });
    }
    const existing = await BranchRating.findOne({ where: { booking_id: booking.id, reviewer_id: req.user.id }, transaction });
    if (existing) {
      await transaction.rollback();
      return res.status(409).json({ success: false, message: 'Booking này đã được đánh giá' });
    }
    const review = await BranchRating.create({
      branch_id: booking.branch_id,
      booking_id: booking.id,
      reviewer_id: req.user.id,
      rating,
      comment: req.body.comment ? String(req.body.comment).trim().slice(0, 2000) : null,
    }, { transaction });
    await transaction.commit();
    return res.status(201).json({ success: true, data: review, message: 'Đã gửi đánh giá chi nhánh' });
  } catch (error) {
    await transaction.rollback();
    console.error('createBranchRating error:', error);
    const status = error.name === 'SequelizeUniqueConstraintError' ? 409 : 500;
    return res.status(status).json({
      success: false,
      message: status === 409 ? 'Booking này đã được đánh giá' : 'Không thể gửi đánh giá',
    });
  }
};

export const listBranchRatings = async (req, res) => {
  try {
    const branchId = id(req.params.branchId);
    if (!branchId) return res.status(400).json({ success: false, message: 'Chi nhánh không hợp lệ' });
    const where = { branch_id: branchId, status: 'visible' };
    const [rows, summary] = await Promise.all([
      BranchRating.findAll({
        where,
        include: [{ model: User, as: 'reviewer', attributes: ['id', 'full_name'] }],
        order: [['id', 'DESC']],
        limit: Math.min(id(req.query.limit) || 50, 100),
      }),
      BranchRating.findOne({
        where,
        attributes: [
          [sequelize.fn('AVG', sequelize.col('rating')), 'average'],
          [sequelize.fn('COUNT', sequelize.col('id')), 'count'],
        ],
        raw: true,
      }),
    ]);
    return res.json({
      success: true,
      data: {
        average: Number(Number(summary?.average || 0).toFixed(1)),
        count: Number(summary?.count || 0),
        reviews: rows,
      },
    });
  } catch (error) {
    console.error('listBranchRatings error:', error);
    return res.status(500).json({ success: false, message: 'Không thể tải đánh giá chi nhánh' });
  }
};

export const listAdminBranchRatings = async (req, res) => {
  try {
    const where = {};
    if (req.query.branch_id) where.branch_id = id(req.query.branch_id);
    if (req.query.status && ['visible', 'hidden'].includes(req.query.status)) where.status = req.query.status;
    const rows = await BranchRating.findAll({
      where,
      include: [
        { model: Branch, attributes: ['id', 'name', 'code'] },
        { model: User, as: 'reviewer', attributes: ['id', 'full_name'] },
      ],
      order: [['id', 'DESC']],
      limit: 200,
    });
    return res.json({ success: true, data: rows });
  } catch (error) {
    console.error('listAdminBranchRatings error:', error);
    return res.status(500).json({ success: false, message: 'Không thể tải đánh giá' });
  }
};

export const moderateBranchRating = async (req, res) => {
  try {
    const rating = await BranchRating.findByPk(id(req.params.id));
    if (!rating) return res.status(404).json({ success: false, message: 'Không tìm thấy đánh giá' });
    const status = req.body.status;
    if (!['visible', 'hidden'].includes(status)) return res.status(400).json({ success: false, message: 'Trạng thái không hợp lệ' });
    await rating.update({
      status,
      moderated_by: req.user.id,
      moderated_at: new Date(),
      moderation_note: req.body.note ? String(req.body.note).trim().slice(0, 500) : null,
    });
    return res.json({ success: true, data: rating, message: 'Đã cập nhật kiểm duyệt' });
  } catch (error) {
    console.error('moderateBranchRating error:', error);
    return res.status(500).json({ success: false, message: 'Không thể kiểm duyệt đánh giá' });
  }
};
