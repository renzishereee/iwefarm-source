import { Op } from 'sequelize';
import { sequelize } from '../config/database.js';
import {
  Booking,
  Branch,
  BranchMember,
  Conversation,
  ConversationParticipant,
  Message,
  User,
} from '../models/index.js';

const positiveId = (value) => {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
};
const STAFF_ROLES = new Set(['admin', 'staff', 'manager']);

const isBranchMember = async (userId, branchId) => {
  const [member, managedBranch] = await Promise.all([
    BranchMember.findOne({ where: { user_id: userId, branch_id: branchId, is_active: true } }),
    Branch.findOne({ where: { id: branchId, manager_id: userId }, attributes: ['id'] }),
  ]);
  return Boolean(member || managedBranch);
};

const canAccess = async (user, conversation) => {
  if (user.role === 'admin') return true;
  const participant = await ConversationParticipant.findOne({
    where: { conversation_id: conversation.id, user_id: user.id, left_at: null },
  });
  if (participant) return true;
  if (conversation.branch_id && conversation.type !== 'support') {
    return STAFF_ROLES.has(user.role) && await isBranchMember(user.id, conversation.branch_id);
  }
  return false;
};

export const createConversation = async (req, res) => {
  const transaction = await sequelize.transaction();
  try {
    const type = String(req.body.type || 'support');
    if (!['support', 'booking', 'branch_direct', 'branch_internal'].includes(type)) {
      await transaction.rollback();
      return res.status(400).json({ success: false, message: 'Loại hội thoại không hợp lệ' });
    }
    const branchId = positiveId(req.body.branch_id);
    const bookingId = positiveId(req.body.booking_id);
    if (type !== 'support' && !branchId) {
      await transaction.rollback();
      return res.status(400).json({ success: false, message: 'Hội thoại này cần chi nhánh' });
    }
    const branch = branchId
      ? await Branch.findByPk(branchId, {
        transaction,
        lock: transaction.LOCK.UPDATE,
        attributes: ['id', 'manager_id'],
      })
      : null;
    if (branchId && !branch) {
      await transaction.rollback();
      return res.status(404).json({ success: false, message: 'Không tìm thấy chi nhánh' });
    }
    let booking = null;
    if (type === 'booking') {
      booking = await Booking.findOne({
        where: { id: bookingId, branch_id: branchId },
        transaction,
        lock: transaction.LOCK.UPDATE,
      });
      if (!booking || (
        Number(booking.user_id) !== Number(req.user.id)
        && req.user.role !== 'admin'
        && !await isBranchMember(req.user.id, branchId)
      )) {
        await transaction.rollback();
        return res.status(403).json({ success: false, message: 'Bạn không có quyền mở chat booking này' });
      }
    }
    if (type === 'branch_internal' && !(req.user.role === 'admin' || await isBranchMember(req.user.id, branchId))) {
      await transaction.rollback();
      return res.status(403).json({ success: false, message: 'Bạn không thuộc chi nhánh này' });
    }
    if (type === 'support') {
      await User.findByPk(req.user.id, {
        transaction,
        lock: transaction.LOCK.UPDATE,
        attributes: ['id'],
      });
    }
    const existingWhere = type === 'support'
      ? { type, created_by: req.user.id, is_closed: false }
      : type === 'booking'
        ? { type, booking_id: bookingId, is_closed: false }
        : type === 'branch_internal'
          ? { type, branch_id: branchId, is_closed: false }
          : { type, branch_id: branchId, created_by: req.user.id, is_closed: false };
    if (existingWhere) {
      const existing = await Conversation.findOne({ where: existingWhere, transaction, lock: transaction.LOCK.UPDATE });
      if (existing) {
        const [participant, created] = await ConversationParticipant.findOrCreate({
          where: { conversation_id: existing.id, user_id: req.user.id },
          defaults: { conversation_id: existing.id, user_id: req.user.id },
          transaction,
        });
        if (!created && participant.left_at) {
          await participant.update({ left_at: null, joined_at: new Date() }, { transaction });
        }
        await transaction.commit();
        return res.json({ success: true, data: existing, idempotent: true });
      }
    }
    const conversation = await Conversation.create({
      type,
      branch_id: branchId,
      booking_id: bookingId,
      title: req.body.title ? String(req.body.title).trim() : null,
      created_by: req.user.id,
    }, { transaction });
    const participantIds = new Set([Number(req.user.id)]);
    if (booking) participantIds.add(Number(booking.user_id));
    if (branchId && ['booking', 'branch_direct', 'branch_internal'].includes(type)) {
      const members = await BranchMember.findAll({
        where: { branch_id: branchId, is_active: true },
        attributes: ['user_id'],
        transaction,
        raw: true,
      });
      members.forEach((member) => participantIds.add(Number(member.user_id)));
      if (branch.manager_id) participantIds.add(Number(branch.manager_id));
    }
    if (type === 'support') {
      const supportUsers = await User.findAll({
        where: { role: { [Op.in]: ['admin', 'staff'] }, is_active: true, is_deleted: false },
        attributes: ['id'],
        transaction,
        raw: true,
      });
      supportUsers.forEach((member) => participantIds.add(Number(member.id)));
    }
    for (const participantId of participantIds) {
      await ConversationParticipant.create({ conversation_id: conversation.id, user_id: participantId }, { transaction });
    }
    await transaction.commit();
    return res.status(201).json({ success: true, data: conversation, message: 'Đã tạo hội thoại' });
  } catch (error) {
    await transaction.rollback();
    console.error('createConversation error:', error);
    return res.status(500).json({ success: false, message: 'Không thể tạo hội thoại' });
  }
};

export const listConversations = async (req, res) => {
  try {
    const memberships = await ConversationParticipant.findAll({
      where: { user_id: req.user.id, left_at: null },
      attributes: ['conversation_id'],
      raw: true,
    });
    const ids = memberships.map((row) => row.conversation_id);
    let where = {};
    if (req.user.role !== 'admin') {
      const [branchMemberships, managedBranches] = STAFF_ROLES.has(req.user.role)
        ? await Promise.all([
          BranchMember.findAll({
            where: { user_id: req.user.id, is_active: true },
            attributes: ['branch_id'],
            raw: true,
          }),
          Branch.findAll({
            where: { manager_id: req.user.id },
            attributes: ['id'],
            raw: true,
          }),
        ])
        : [[], []];
      const branchIds = [...new Set([
        ...branchMemberships.map((row) => Number(row.branch_id)),
        ...managedBranches.map((row) => Number(row.id)),
      ])];
      const scopes = [];
      if (ids.length) scopes.push({ id: { [Op.in]: ids } });
      if (branchIds.length) {
        scopes.push({
          branch_id: { [Op.in]: branchIds },
          type: { [Op.in]: ['booking', 'branch_direct', 'branch_internal'] },
        });
      }
      where = scopes.length ? { [Op.or]: scopes } : { id: -1 };
    }
    const rows = await Conversation.findAll({
      where,
      include: [
        { model: ConversationParticipant, as: 'participants', include: [{ model: User, as: 'user', attributes: ['id', 'full_name', 'avatar_url', 'role'] }] },
        { model: Branch, attributes: ['id', 'name', 'code'], required: false },
        { model: Booking, attributes: ['id', 'booking_no'], required: false },
      ],
      order: [['updated_at', 'DESC']],
      limit: 100,
    });
    const data = await Promise.all(rows.map(async (conversation) => {
      const plain = conversation.toJSON();
      const myParticipant = plain.participants?.find((participant) => Number(participant.user_id) === Number(req.user.id));
      const unreadWhere = {
        conversation_id: conversation.id,
        from_user_id: { [Op.ne]: req.user.id },
      };
      if (myParticipant?.last_read_at) unreadWhere.created_at = { [Op.gt]: myParticipant.last_read_at };
      const unread_count = await Message.count({ where: unreadWhere });
      const last_message = await Message.findOne({
        where: { conversation_id: conversation.id },
        order: [['id', 'DESC']],
        attributes: ['id', 'from_user_id', 'content', 'created_at'],
      });
      return { ...plain, unread_count, last_message };
    }));
    return res.json({ success: true, data });
  } catch (error) {
    console.error('listConversations error:', error);
    return res.status(500).json({ success: false, message: 'Không thể tải hội thoại' });
  }
};

export const getConversation = async (req, res) => {
  try {
    const conversation = await Conversation.findByPk(positiveId(req.params.id), {
      include: [
        { model: ConversationParticipant, as: 'participants', include: [{ model: User, as: 'user', attributes: ['id', 'full_name', 'avatar_url', 'role'] }] },
        { model: Branch, attributes: ['id', 'name', 'code'], required: false },
        { model: Booking, attributes: ['id', 'booking_no'], required: false },
      ],
    });
    if (!conversation) return res.status(404).json({ success: false, message: 'Không tìm thấy hội thoại' });
    if (!await canAccess(req.user, conversation)) return res.status(403).json({ success: false, message: 'Bạn không có quyền xem hội thoại' });
    return res.json({ success: true, data: conversation });
  } catch (error) {
    console.error('getConversation error:', error);
    return res.status(500).json({ success: false, message: 'Không thể tải hội thoại' });
  }
};

export const markConversationRead = async (req, res) => {
  try {
    const conversationId = positiveId(req.params.id);
    const conversation = await Conversation.findByPk(conversationId);
    if (!conversation) return res.status(404).json({ success: false, message: 'Không tìm thấy hội thoại' });
    if (!await canAccess(req.user, conversation)) {
      return res.status(403).json({ success: false, message: 'Bạn không có quyền xem hội thoại' });
    }
    let participant = await ConversationParticipant.findOne({ where: { conversation_id: conversationId, user_id: req.user.id, left_at: null } });
    if (!participant) {
      const [membership] = await ConversationParticipant.findOrCreate({
        where: { conversation_id: conversationId, user_id: req.user.id },
        defaults: { conversation_id: conversationId, user_id: req.user.id },
      });
      participant = membership;
      if (participant.left_at) await participant.update({ left_at: null, joined_at: new Date() });
    }
    await participant.update({ last_read_at: new Date() });
    return res.json({ success: true, message: 'Đã đánh dấu đã đọc' });
  } catch (error) {
    console.error('markConversationRead error:', error);
    return res.status(500).json({ success: false, message: 'Không thể cập nhật trạng thái đọc' });
  }
};
