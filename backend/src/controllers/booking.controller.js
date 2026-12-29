import { Op } from 'sequelize';
import { sequelize } from '../config/database.js';
import {
  Booking,
  BookingChangeLog,
  BookingResource,
  BookingPriceAdjustment,
  Branch,
  BranchMember,
  TimeCreditTransaction,
  TimeWallet,
  ReferralReward,
  Conversation,
  ConversationParticipant,
  User,
} from '../models/index.js';
import { changeTimeBalance, getOrCreateTimeWallet } from '../services/TimeCreditService.js';
import NotificationService from '../services/NotificationService.js';
import { sendAndPersistToUser } from '../helpers/notificationHelper.js';
import {
  bookingDurationMinutes,
  calculateBookingPricing,
  isAllowedBookingTransition,
} from '../helpers/nestBusinessRules.js';

const ACTIVE_STATUSES = ['pending', 'confirmed'];
const ELEVATED_ROLES = new Set(['admin', 'staff', 'manager']);

const positiveInt = (value) => {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
};

const dateValue = (value) => {
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

const bookingNumber = () =>
  `BK${Date.now()}${Math.floor(1000 + Math.random() * 9000)}`;

const durationMinutes = bookingDurationMinutes;

const userBranchIds = async (user) => {
  if (user.role === 'admin') return null;
  const memberships = await BranchMember.findAll({
    where: { user_id: user.id, is_active: true },
    attributes: ['branch_id'],
    raw: true,
  });
  const ids = memberships.map((membership) => Number(membership.branch_id));
  if (user.role === 'manager') {
    const managed = await Branch.findAll({
      where: { manager_id: user.id },
      attributes: ['id'],
      raw: true,
    });
    managed.forEach((branch) => ids.push(Number(branch.id)));
  }
  return [...new Set(ids)];
};

const canManageBranch = async (user, branchId) => {
  if (user.role === 'admin') return true;
  if (!ELEVATED_ROLES.has(user.role)) return false;
  const ids = await userBranchIds(user);
  return ids.includes(Number(branchId));
};

const findConflict = (resourceId, startAt, endAt, transaction, excludeBookingId = null) => {
  const where = {
    resource_id: resourceId,
    status: { [Op.in]: ACTIVE_STATUSES },
    start_at: { [Op.lt]: endAt },
    end_at: { [Op.gt]: startAt },
  };
  if (excludeBookingId) where.id = { [Op.ne]: excludeBookingId };
  return Booking.findOne({ where, transaction, lock: transaction.LOCK.UPDATE });
};

const bookingInclude = [
  { model: Branch, attributes: ['id', 'name', 'code', 'address'] },
  { model: BookingResource, as: 'resource', attributes: ['id', 'name', 'code', 'hourly_rate'] },
  { model: User, as: 'customer', attributes: ['id', 'full_name', 'phone', 'email'] },
];

const notifyBooking = (userId, type, booking) => {
  const template = NotificationService.createNotificationTemplate(type, {
    bookingId: booking.id,
    bookingNo: booking.booking_no,
    branchId: booking.branch_id,
    branchName: booking.Branch?.name,
  });
  if (template) {
    sendAndPersistToUser(userId, template).catch((error) =>
      console.error(`Booking notification ${type} failed:`, error)
    );
  }
};

const notifyBookingAudience = async (type, booking, actorId = null) => {
  const recipients = new Set([Number(booking.user_id)]);
  const [members, branch, admins] = await Promise.all([
    BranchMember.findAll({
      where: { branch_id: booking.branch_id, is_active: true },
      attributes: ['user_id'],
      raw: true,
    }),
    Branch.findByPk(booking.branch_id, { attributes: ['manager_id'], raw: true }),
    User.findAll({
      where: { role: 'admin', is_active: true, is_deleted: false },
      attributes: ['id'],
      raw: true,
    }),
  ]);
  members.forEach((member) => recipients.add(Number(member.user_id)));
  if (branch?.manager_id) recipients.add(Number(branch.manager_id));
  admins.forEach((admin) => recipients.add(Number(admin.id)));
  if (actorId) recipients.delete(Number(actorId));
  for (const userId of recipients) notifyBooking(userId, type, booking);
};

export const listResources = async (req, res) => {
  try {
    const branchId = positiveInt(req.query.branch_id);
    if (!branchId) return res.status(400).json({ success: false, message: 'branch_id không hợp lệ' });
    if (ELEVATED_ROLES.has(req.user.role) && !await canManageBranch(req.user, branchId)) {
      return res.status(403).json({ success: false, message: 'Bạn không quản lý chi nhánh này' });
    }
    const where = { branch_id: branchId };
    if (!ELEVATED_ROLES.has(req.user.role)) where.is_active = true;
    const resources = await BookingResource.findAll({
      where,
      order: [['name', 'ASC']],
    });
    return res.json({ success: true, data: resources });
  } catch (error) {
    console.error('listResources error:', error);
    return res.status(500).json({ success: false, message: 'Không thể tải danh sách box' });
  }
};

export const createResource = async (req, res) => {
  try {
    const branchId = positiveInt(req.body.branch_id);
    const hourlyRate = Number(req.body.hourly_rate);
    const capacity = positiveInt(req.body.capacity ?? 1);
    if (!branchId || !String(req.body.name || '').trim() || !String(req.body.code || '').trim()) {
      return res.status(400).json({ success: false, message: 'Chi nhánh, tên và mã box là bắt buộc' });
    }
    if (!Number.isInteger(hourlyRate) || hourlyRate < 0 || !capacity) {
      return res.status(400).json({ success: false, message: 'Giá hoặc sức chứa không hợp lệ' });
    }
    if (!await canManageBranch(req.user, branchId)) {
      return res.status(403).json({ success: false, message: 'Bạn không quản lý chi nhánh này' });
    }
    const resource = await BookingResource.create({
      branch_id: branchId,
      name: String(req.body.name).trim(),
      code: String(req.body.code).trim().toUpperCase(),
      hourly_rate: hourlyRate,
      capacity,
      is_active: req.body.is_active !== false,
    });
    return res.status(201).json({ success: true, data: resource, message: 'Đã tạo box' });
  } catch (error) {
    console.error('createResource error:', error);
    const status = error.name === 'SequelizeUniqueConstraintError' ? 409 : 500;
    return res.status(status).json({ success: false, message: status === 409 ? 'Mã box đã tồn tại trong chi nhánh' : 'Không thể tạo box' });
  }
};

export const checkAvailability = async (req, res) => {
  try {
    const resourceId = positiveInt(req.query.resource_id);
    const startAt = dateValue(req.query.start_at);
    const endAt = dateValue(req.query.end_at);
    if (!resourceId || !startAt || !endAt || startAt >= endAt) {
      return res.status(400).json({ success: false, message: 'Khung giờ không hợp lệ' });
    }
    const resource = await BookingResource.findOne({
      where: { id: resourceId, is_active: true },
      attributes: ['id'],
    });
    if (!resource) {
      return res.status(404).json({ success: false, message: 'Box không tồn tại hoặc đang tắt' });
    }
    const conflict = await Booking.findOne({
      where: {
        resource_id: resourceId,
        status: { [Op.in]: ACTIVE_STATUSES },
        start_at: { [Op.lt]: endAt },
        end_at: { [Op.gt]: startAt },
      },
      attributes: ['id'],
    });
    return res.json({ success: true, data: { available: !conflict } });
  } catch (error) {
    console.error('checkAvailability error:', error);
    return res.status(500).json({ success: false, message: 'Không thể kiểm tra lịch trống' });
  }
};

export const createBooking = async (req, res) => {
  const transaction = await sequelize.transaction();
  try {
    const resourceId = positiveInt(req.body.resource_id);
    const startAt = dateValue(req.body.start_at);
    const endAt = dateValue(req.body.end_at);
    const requestedUserId = positiveInt(req.body.user_id);
    const userId = ELEVATED_ROLES.has(req.user.role) && requestedUserId ? requestedUserId : Number(req.user.id);
    const requestedCredit = Math.max(0, Number(req.body.credit_minutes || 0));

    if (!resourceId || !startAt || !endAt || startAt >= endAt || startAt <= new Date()) {
      await transaction.rollback();
      return res.status(400).json({ success: false, message: 'Khung giờ booking không hợp lệ' });
    }
    if (!Number.isInteger(requestedCredit)) {
      await transaction.rollback();
      return res.status(400).json({ success: false, message: 'Số phút ưu đãi không hợp lệ' });
    }

    const resource = await BookingResource.findOne({
      where: { id: resourceId, is_active: true },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!resource) {
      await transaction.rollback();
      return res.status(404).json({ success: false, message: 'Box không tồn tại hoặc đang tắt' });
    }
    if (userId !== Number(req.user.id) && !await canManageBranch(req.user, resource.branch_id)) {
      await transaction.rollback();
      return res.status(403).json({ success: false, message: 'Bạn không quản lý chi nhánh này' });
    }

    const conflict = await findConflict(resourceId, startAt, endAt, transaction);
    if (conflict) {
      await transaction.rollback();
      return res.status(409).json({ success: false, message: 'Box đã có booking trong khung giờ này' });
    }

    const minutes = durationMinutes(startAt, endAt);
    if (minutes < 30 || minutes > 24 * 60) {
      await transaction.rollback();
      return res.status(400).json({ success: false, message: 'Thời lượng booking phải từ 30 phút đến 24 giờ' });
    }
    let creditMinutes = 0;
    if (requestedCredit > 0) {
      await getOrCreateTimeWallet(userId, transaction);
      const wallet = await TimeWallet.findByPk(userId, { transaction, lock: transaction.LOCK.UPDATE });
      creditMinutes = Math.min(requestedCredit, Number(wallet.balance_minutes), minutes);
    }
    const pricing = calculateBookingPricing(resource.hourly_rate, minutes, creditMinutes);

    const booking = await Booking.create({
      booking_no: bookingNumber(),
      user_id: userId,
      branch_id: resource.branch_id,
      resource_id: resource.id,
      start_at: startAt,
      end_at: endAt,
      duration_minutes: minutes,
      base_amount: pricing.baseAmount,
      credit_minutes_used: pricing.appliedCreditMinutes,
      payable_amount: pricing.payableAmount,
      status: 'pending',
      note: req.body.note ? String(req.body.note).trim() : null,
      created_by: req.user.id,
    }, { transaction });

    if (creditMinutes > 0) {
      await changeTimeBalance({
        userId,
        amountMinutes: -creditMinutes,
        type: 'booking_spent',
        idempotencyKey: `booking:${booking.id}:spend`,
        sourceType: 'booking',
        sourceId: booking.id,
        note: `Dùng ${creditMinutes} phút cho ${booking.booking_no}`,
        transaction,
      });
    }
    await BookingChangeLog.create({
      booking_id: booking.id,
      actor_id: req.user.id,
      action: 'created',
      new_values: booking.toJSON(),
    }, { transaction });
    const conversation = await Conversation.create({
      type: 'booking',
      branch_id: booking.branch_id,
      booking_id: booking.id,
      title: `Booking ${booking.booking_no}`,
      created_by: req.user.id,
    }, { transaction });
    const [branchMembers, branch] = await Promise.all([
      BranchMember.findAll({
        where: { branch_id: booking.branch_id, is_active: true },
        attributes: ['user_id'],
        transaction,
        raw: true,
      }),
      Branch.findByPk(booking.branch_id, { attributes: ['manager_id'], transaction, raw: true }),
    ]);
    const conversationUserIds = new Set([Number(userId), ...branchMembers.map((member) => Number(member.user_id))]);
    if (branch?.manager_id) conversationUserIds.add(Number(branch.manager_id));
    for (const participantId of conversationUserIds) {
      await ConversationParticipant.create({
        conversation_id: conversation.id,
        user_id: participantId,
      }, { transaction });
    }
    await transaction.commit();
    notifyBookingAudience('BOOKING_CREATED', booking, req.user.id)
      .catch((error) => console.error('Booking audience notification failed:', error));
    return res.status(201).json({ success: true, data: booking, message: 'Đã tạo booking' });
  } catch (error) {
    await transaction.rollback();
    console.error('createBooking error:', error);
    return res.status(500).json({ success: false, message: 'Không thể tạo booking' });
  }
};

export const listBookings = async (req, res) => {
  try {
    const page = positiveInt(req.query.page) || 1;
    const limit = Math.min(positiveInt(req.query.limit) || 20, 100);
    const where = {};
    const requestedBranchId = req.query.branch_id === undefined
      ? null
      : positiveInt(req.query.branch_id);
    if (req.query.branch_id !== undefined && !requestedBranchId) {
      return res.status(400).json({ success: false, message: 'branch_id không hợp lệ' });
    }
    if (ELEVATED_ROLES.has(req.user.role)) {
      const scopedBranches = await userBranchIds(req.user);
      if (scopedBranches !== null) {
        if (!scopedBranches.length) return res.json({ success: true, data: [], pagination: { currentPage: page, totalPages: 0, totalItems: 0 } });
        if (requestedBranchId && !scopedBranches.includes(requestedBranchId)) {
          return res.status(403).json({ success: false, message: 'Bạn không quản lý chi nhánh này' });
        }
        where.branch_id = requestedBranchId || { [Op.in]: scopedBranches };
      } else if (requestedBranchId) {
        where.branch_id = requestedBranchId;
      }
    } else {
      where.user_id = req.user.id;
    }
    if (req.query.status) {
      if (!['pending', 'confirmed', 'completed', 'cancelled'].includes(req.query.status)) {
        return res.status(400).json({ success: false, message: 'Trạng thái booking không hợp lệ' });
      }
      where.status = req.query.status;
    }
    const { count, rows } = await Booking.findAndCountAll({
      where,
      include: [
        ...bookingInclude,
        { model: Conversation, as: 'conversations', attributes: ['id', 'type', 'title'], required: false },
      ],
      distinct: true,
      limit,
      offset: (page - 1) * limit,
      order: [['start_at', 'DESC']],
    });
    return res.json({
      success: true,
      data: rows,
      pagination: { currentPage: page, totalPages: Math.ceil(count / limit), totalItems: count, itemsPerPage: limit },
    });
  } catch (error) {
    console.error('listBookings error:', error);
    return res.status(500).json({ success: false, message: 'Không thể tải booking' });
  }
};

export const getBooking = async (req, res) => {
  try {
    const booking = await Booking.findByPk(positiveInt(req.params.id), {
      include: [
        ...bookingInclude,
        { model: BookingChangeLog, as: 'changeLogs', include: [{ model: User, as: 'actor', attributes: ['id', 'full_name'] }] },
      ],
      order: [[{ model: BookingChangeLog, as: 'changeLogs' }, 'id', 'ASC']],
    });
    if (!booking) return res.status(404).json({ success: false, message: 'Không tìm thấy booking' });
    if (Number(booking.user_id) !== Number(req.user.id) && !await canManageBranch(req.user, booking.branch_id)) {
      return res.status(403).json({ success: false, message: 'Bạn không có quyền xem booking này' });
    }
    return res.json({ success: true, data: booking });
  } catch (error) {
    console.error('getBooking error:', error);
    return res.status(500).json({ success: false, message: 'Không thể tải booking' });
  }
};

export const rescheduleBooking = async (req, res) => {
  const transaction = await sequelize.transaction();
  try {
    const bookingId = positiveInt(req.params.id);
    const booking = await Booking.findByPk(bookingId, { transaction, lock: transaction.LOCK.UPDATE });
    if (!booking) {
      await transaction.rollback();
      return res.status(404).json({ success: false, message: 'Không tìm thấy booking' });
    }
    if (!ACTIVE_STATUSES.includes(booking.status)) {
      await transaction.rollback();
      return res.status(409).json({ success: false, message: 'Booking ở trạng thái này không thể chuyển giờ' });
    }
    if (Number(booking.user_id) !== Number(req.user.id) && !await canManageBranch(req.user, booking.branch_id)) {
      await transaction.rollback();
      return res.status(403).json({ success: false, message: 'Bạn không có quyền chuyển booking này' });
    }

    const resourceId = positiveInt(req.body.resource_id) || Number(booking.resource_id);
    const startAt = dateValue(req.body.start_at);
    const endAt = dateValue(req.body.end_at);
    if (!startAt || !endAt || startAt >= endAt || startAt <= new Date()) {
      await transaction.rollback();
      return res.status(400).json({ success: false, message: 'Khung giờ mới không hợp lệ' });
    }
    const resource = await BookingResource.findOne({
      where: { id: resourceId, branch_id: booking.branch_id, is_active: true },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!resource) {
      await transaction.rollback();
      return res.status(404).json({ success: false, message: 'Box mới không hợp lệ' });
    }
    const conflict = await findConflict(resource.id, startAt, endAt, transaction, booking.id);
    if (conflict) {
      await transaction.rollback();
      return res.status(409).json({ success: false, message: 'Box đã có booking trong khung giờ mới' });
    }

    const minutes = durationMinutes(startAt, endAt);
    if (minutes < 30 || minutes > 24 * 60) {
      await transaction.rollback();
      return res.status(400).json({ success: false, message: 'Thời lượng booking phải từ 30 phút đến 24 giờ' });
    }
    const pricing = calculateBookingPricing(
      resource.hourly_rate,
      minutes,
      Number(booking.credit_minutes_used)
    );
    const baseAmount = pricing.baseAmount;
    const creditedMinutes = pricing.appliedCreditMinutes;
    const payableAmount = pricing.payableAmount;
    const priceDifference = payableAmount - Number(booking.payable_amount);
    const oldValues = booking.toJSON();

    const refundedMinutes = Number(booking.credit_minutes_used) - creditedMinutes;
    if (refundedMinutes > 0) {
      await changeTimeBalance({
        userId: booking.user_id,
        amountMinutes: refundedMinutes,
        type: 'booking_refund',
        idempotencyKey: `booking:${booking.id}:reschedule:${startAt.toISOString()}:refund`,
        sourceType: 'booking',
        sourceId: booking.id,
        note: `Hoàn ${refundedMinutes} phút do rút ngắn ${booking.booking_no}`,
        transaction,
      });
    }

    await booking.update({
      resource_id: resource.id,
      start_at: startAt,
      end_at: endAt,
      duration_minutes: minutes,
      base_amount: baseAmount,
      credit_minutes_used: creditedMinutes,
      payable_amount: payableAmount,
    }, { transaction });
    const changeLog = await BookingChangeLog.create({
      booking_id: booking.id,
      actor_id: req.user.id,
      action: 'rescheduled',
      old_values: oldValues,
      new_values: booking.toJSON(),
      price_difference: priceDifference,
      reason: req.body.reason ? String(req.body.reason).trim() : null,
    }, { transaction });
    if (priceDifference !== 0) {
      await BookingPriceAdjustment.create({
        booking_id: booking.id,
        change_log_id: changeLog.id,
        type: priceDifference > 0 ? 'additional_charge' : 'refund',
        amount: Math.abs(priceDifference),
        status: 'pending',
      }, { transaction });
    }
    await transaction.commit();
    notifyBookingAudience('BOOKING_RESCHEDULED', booking, req.user.id)
      .catch((error) => console.error('Booking audience notification failed:', error));
    return res.json({
      success: true,
      data: { booking, price_difference: priceDifference },
      message: priceDifference > 0
        ? `Đã chuyển giờ; cần thanh toán thêm ${priceDifference}`
        : priceDifference < 0
          ? `Đã chuyển giờ; cần hoàn ${Math.abs(priceDifference)}`
          : 'Đã chuyển giờ booking',
    });
  } catch (error) {
    await transaction.rollback();
    console.error('rescheduleBooking error:', error);
    return res.status(500).json({ success: false, message: 'Không thể chuyển giờ booking' });
  }
};

export const updateBookingStatus = async (req, res) => {
  const transaction = await sequelize.transaction();
  try {
    const booking = await Booking.findByPk(positiveInt(req.params.id), { transaction, lock: transaction.LOCK.UPDATE });
    if (!booking) {
      await transaction.rollback();
      return res.status(404).json({ success: false, message: 'Không tìm thấy booking' });
    }
    const nextStatus = String(req.body.status || '');
    if (!['confirmed', 'completed', 'cancelled'].includes(nextStatus)) {
      await transaction.rollback();
      return res.status(400).json({ success: false, message: 'Trạng thái không hợp lệ' });
    }
    if (!isAllowedBookingTransition(booking.status, nextStatus)) {
      await transaction.rollback();
      return res.status(409).json({ success: false, message: 'Không thể chuyển booking sang trạng thái này' });
    }
    if (nextStatus === 'completed' && new Date(booking.end_at) > new Date()) {
      await transaction.rollback();
      return res.status(409).json({ success: false, message: 'Chỉ có thể hoàn tất booking sau giờ kết thúc' });
    }
    const isOwnerCancel = Number(booking.user_id) === Number(req.user.id) && nextStatus === 'cancelled';
    if (!isOwnerCancel && !await canManageBranch(req.user, booking.branch_id)) {
      await transaction.rollback();
      return res.status(403).json({ success: false, message: 'Bạn không có quyền cập nhật booking này' });
    }
    const oldStatus = booking.status;
    const updates = { status: nextStatus };
    if (nextStatus === 'completed') updates.completed_at = new Date();
    if (nextStatus === 'cancelled') updates.cancelled_at = new Date();
    await booking.update(updates, { transaction });

    if (nextStatus === 'cancelled' && Number(booking.credit_minutes_used) > 0) {
      await changeTimeBalance({
        userId: booking.user_id,
        amountMinutes: Number(booking.credit_minutes_used),
        type: 'booking_refund',
        idempotencyKey: `booking:${booking.id}:refund`,
        sourceType: 'booking',
        sourceId: booking.id,
        note: `Hoàn phút do hủy ${booking.booking_no}`,
        transaction,
      });
    }
    if (nextStatus === 'cancelled') {
      await BookingPriceAdjustment.update(
        { status: 'cancelled' },
        { where: { booking_id: booking.id, status: 'pending' }, transaction }
      );
    }
    await BookingChangeLog.create({
      booking_id: booking.id,
      actor_id: req.user.id,
      action: nextStatus === 'cancelled' ? 'cancelled' : 'status_changed',
      old_values: { status: oldStatus },
      new_values: { status: nextStatus },
      reason: req.body.reason ? String(req.body.reason).trim() : null,
    }, { transaction });
    await transaction.commit();
    notifyBookingAudience(nextStatus === 'completed' ? 'BOOKING_COMPLETED' : nextStatus === 'cancelled' ? 'BOOKING_CANCELLED' : 'BOOKING_CONFIRMED', booking, req.user.id)
      .catch((error) => console.error('Booking audience notification failed:', error));
    return res.json({ success: true, data: booking, message: 'Đã cập nhật booking' });
  } catch (error) {
    await transaction.rollback();
    console.error('updateBookingStatus error:', error);
    return res.status(500).json({ success: false, message: 'Không thể cập nhật booking' });
  }
};

export const getMyTimeWallet = async (req, res) => {
  try {
    const wallet = await getOrCreateTimeWallet(req.user.id);
    const transactions = await TimeCreditTransaction.findAll({
      where: { user_id: req.user.id },
      limit: 50,
      order: [['id', 'DESC']],
    });
    return res.json({ success: true, data: { wallet, transactions } });
  } catch (error) {
    console.error('getMyTimeWallet error:', error);
    return res.status(500).json({ success: false, message: 'Không thể tải ví giờ' });
  }
};

export const listReferralRewards = async (req, res) => {
  try {
    const rows = await ReferralReward.findAll({
      include: [
        { model: User, as: 'referrer', attributes: ['id', 'full_name', 'phone', 'email'] },
        { model: User, as: 'referred', attributes: ['id', 'full_name', 'phone', 'email'] },
      ],
      order: [['id', 'DESC']],
      limit: 500,
    });
    return res.json({ success: true, data: rows });
  } catch (error) {
    console.error('listReferralRewards error:', error);
    return res.status(500).json({ success: false, message: 'Không thể tải lịch sử thưởng giới thiệu' });
  }
};

export const listPriceAdjustments = async (req, res) => {
  try {
    const where = {};
    if (req.query.status) where.status = req.query.status;
    const branchIds = await userBranchIds(req.user);
    if (branchIds !== null && !branchIds.length) {
      return res.json({ success: true, data: [] });
    }
    const rows = await BookingPriceAdjustment.findAll({
      where,
      include: [{
        model: Booking,
        required: true,
        ...(branchIds === null ? {} : { where: { branch_id: { [Op.in]: branchIds } } }),
        include: bookingInclude,
      }],
      order: [['id', 'DESC']],
      limit: 500,
    });
    return res.json({ success: true, data: rows });
  } catch (error) {
    console.error('listPriceAdjustments error:', error);
    return res.status(500).json({ success: false, message: 'Không thể tải chênh lệch giá booking' });
  }
};

export const settlePriceAdjustment = async (req, res) => {
  const transaction = await sequelize.transaction();
  try {
    const adjustment = await BookingPriceAdjustment.findByPk(positiveInt(req.params.id), {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!adjustment) {
      await transaction.rollback();
      return res.status(404).json({ success: false, message: 'Không tìm thấy chênh lệch giá' });
    }
    const booking = await Booking.findByPk(adjustment.booking_id, { transaction });
    if (!booking || !await canManageBranch(req.user, booking.branch_id)) {
      await transaction.rollback();
      return res.status(403).json({ success: false, message: 'Bạn không quản lý chi nhánh này' });
    }
    if (adjustment.status !== 'pending') {
      await transaction.rollback();
      return res.status(409).json({ success: false, message: 'Chênh lệch giá đã được xử lý' });
    }
    await adjustment.update(
      { status: 'settled', settled_by: req.user.id, settled_at: new Date() },
      { transaction }
    );
    await transaction.commit();
    return res.json({ success: true, data: adjustment, message: 'Đã xác nhận xử lý chênh lệch giá' });
  } catch (error) {
    await transaction.rollback();
    console.error('settlePriceAdjustment error:', error);
    return res.status(500).json({ success: false, message: 'Không thể xử lý chênh lệch giá' });
  }
};
