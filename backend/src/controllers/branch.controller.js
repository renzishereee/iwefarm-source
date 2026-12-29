import { Branch, BranchMember, Conversation, ConversationParticipant, User } from "../models/index.js";
import { Op } from "sequelize";
import { sequelize } from "../config/database.js";
import Common from "../helpers/Common.js";

const parsePositiveInt = (value, fallback = null) => {
  const raw = Array.isArray(value) ? value[0] : value;
  const number = Number(raw);
  return Number.isInteger(number) && number > 0 ? number : fallback;
};

const parsePagination = (query, defaultLimit = 10) => {
  const page = parsePositiveInt(query.page, 1);
  const limit = Math.min(parsePositiveInt(query.limit, defaultLimit), 100);
  return { page, limit, offset: (page - 1) * limit };
};

export const getBranches = async (req, res) => {
  try {
    const { search } = req.query;
    const { page, limit, offset } = parsePagination(req.query);

    const whereClause = {};

    if (search) {
      whereClause[Op.or] = [
        { name: { [Op.like]: `%${search}%` } },
        { code: { [Op.like]: `%${search}%` } },
        { address: { [Op.like]: `%${search}%` } },
        { email: { [Op.like]: `%${search}%` } },
        { phone: { [Op.like]: `%${search}%` } }
      ];
    }

    const { count, rows } = await Branch.findAndCountAll({
      where: whereClause,
      include: [
        {
          model: User,
          attributes: ['id', 'full_name', 'email', 'phone', 'avatar_url'],
          foreignKey: 'manager_id',
          required: false
        }
      ],
      limit,
      offset,
      order: [["created_at", "DESC"]],
    });

    res.json({
      success: true,
      data: {
        branches: rows,
        pagination: {
          currentPage: page,
          totalPages: Math.ceil(count / limit),
          totalItems: count,
          itemsPerPage: limit,
        },
      },
    });
  } catch (error) {
    console.error("Get branches error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi lấy danh sách chi nhánh",
      error: 'Internal server error'
    });
  }
};

export const getBranchById = async (req, res) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: "id chi nhánh không hợp lệ" });
    }

    const branch = await Branch.findByPk(id, {
      include: [
        {
          model: User,
          attributes: ['id', 'full_name', 'email', 'phone', 'avatar_url'],
          foreignKey: 'manager_id',
          required: false
        }
      ]
    });

    if (!branch) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy chi nhánh",
      });
    }

    res.json({
      success: true,
      data: branch,
    });
  } catch (error) {
    console.error("Get branch by ID error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi lấy thông tin chi nhánh",
      error: 'Internal server error'
    });
  }
};

export const getBranchByCode = async (req, res) => {
  try {
    const { code } = req.params;

    const branch = await Branch.findOne({
      where: { code },
      include: [
        {
          model: User,
          attributes: ['id', 'full_name', 'email', 'phone', 'avatar_url'],
          foreignKey: 'manager_id',
          required: false
        }
      ]
    });

    if (!branch) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy chi nhánh với mã này",
      });
    }

    res.json({
      success: true,
      data: branch,
    });
  } catch (error) {
    console.error("Get branch by code error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi lấy thông tin chi nhánh",
      error: 'Internal server error'
    });
  }
};

export const createBranch = async (req, res) => {
  try {
    const { name, code, description, address, phone, email, manager_id, tag, color } = req.body;
    const managerId = manager_id ? parsePositiveInt(manager_id) : null;

    if (!name || !code || !address) {
      return res.status(400).json({
        success: false,
        message: "Tên, mã và địa chỉ chi nhánh là bắt buộc",
      });
    }

    const existingBranch = await Branch.findOne({ where: { code } });
    if (existingBranch) {
      return res.status(400).json({
        success: false,
        message: "Mã chi nhánh này đã tồn tại",
      });
    }

    if (manager_id && !managerId) {
      return res.status(400).json({ success: false, message: "manager_id không hợp lệ" });
    }

    if (managerId) {
      const manager = await User.findOne({ where: { id: managerId, role: 'manager' } });
      if (!manager) {
        return res.status(400).json({
          success: false,
          message: "Người quản lý không tồn tại",
        });
      }
    }

    let imageUrl = null;
    if (req.file) {
      try {
        const uploadResult = await Common.uploadImageToCloudinary(req.file);
        imageUrl = uploadResult.secure_url;
      } catch (uploadError) {
        console.error("Image upload error:", uploadError);
        return res.status(500).json({
          success: false,
          message: "Lỗi khi upload ảnh chi nhánh",
        });
      }
    }

    if (req.body.image_url && !imageUrl) {
      imageUrl = req.body.image_url;
    }

    const branchData = {
      name,
      code,
      description: description || null,
      address,
      phone: phone || null,
      email: email || null,
      manager_id: managerId,
      tag: tag || null,
      color: color || null,
      image_url: imageUrl
    };

    const branch = await Branch.create(branchData);

    const createdBranch = await Branch.findByPk(branch.id, {
      include: [
        {
          model: User,
          attributes: ['id', 'full_name', 'email', 'phone', 'avatar_url'],
          foreignKey: 'manager_id',
          required: false
        }
      ]
    });

    res.status(201).json({
      success: true,
      message: "Tạo chi nhánh thành công",
      data: createdBranch,
    });
  } catch (error) {
    console.error("Create branch error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi tạo chi nhánh",
      error: 'Internal server error'
    });
  }
};

export const updateBranch = async (req, res) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: "id chi nhánh không hợp lệ" });
    }

    const { name, code, description, address, phone, email, manager_id, tag, color } = req.body;
    const managerId = manager_id ? parsePositiveInt(manager_id) : null;

    const branch = await Branch.findByPk(id);
    if (!branch) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy chi nhánh",
      });
    }

    if (code && code !== branch.code) {
      const existingBranch = await Branch.findOne({ where: { code } });
      if (existingBranch) {
        return res.status(400).json({
          success: false,
          message: "Mã chi nhánh này đã tồn tại",
        });
      }
    }

    if (manager_id && !managerId) {
      return res.status(400).json({ success: false, message: "manager_id không hợp lệ" });
    }

    if (managerId) {
      const manager = await User.findOne({ where: { id: managerId, role: 'manager' } });
      if (!manager) {
        return res.status(400).json({
          success: false,
          message: "Người quản lý không tồn tại",
        });
      }
    }

    let imageUrl = null;
    if (req.file) {
      try {
        const uploadResult = await Common.uploadImageToCloudinary(req.file);
        imageUrl = uploadResult.secure_url;
      } catch (uploadError) {
        console.error("Image upload error:", uploadError);
        return res.status(500).json({
          success: false,
          message: "Lỗi khi upload ảnh chi nhánh",
        });
      }
    }

    const updateData = {};
    if (name !== undefined) updateData.name = name;
    if (code !== undefined) updateData.code = code;
    if (description !== undefined) updateData.description = description;
    if (address !== undefined) updateData.address = address;
    if (phone !== undefined) updateData.phone = phone;
    if (email !== undefined) updateData.email = email;
    if (manager_id !== undefined) updateData.manager_id = managerId;
    if (tag !== undefined) updateData.tag = tag;
    if (color !== undefined) updateData.color = color;
    if (imageUrl) updateData.image_url = imageUrl;
    if (req.body.image_url && !imageUrl) updateData.image_url = req.body.image_url;

    if (Object.keys(updateData).length === 0) {
      updateData.updated_at = new Date();
    }

    await branch.update(updateData);

    const updatedBranch = await Branch.findByPk(id, {
      include: [
        {
          model: User,
          attributes: ['id', 'full_name', 'email', 'phone', 'avatar_url'],
          foreignKey: 'manager_id',
          required: false
        }
      ]
    });

    res.json({
      success: true,
      message: "Cập nhật chi nhánh thành công",
      data: updatedBranch,
    });
  } catch (error) {
    console.error("Update branch error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi cập nhật chi nhánh",
      error: 'Internal server error'
    });
  }
};


export const deleteBranch = async (req, res) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: "id chi nhánh không hợp lệ" });
    }

    const branch = await Branch.findByPk(id);
    if (!branch) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy chi nhánh",
      });
    }

    await branch.destroy();

    res.json({
      success: true,
      message: "Xóa chi nhánh thành công",
    });
  } catch (error) {
    console.error("Delete branch error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi xóa chi nhánh",
      error: 'Internal server error'
    });
  }
};

export const getBranchMembers = async (req, res) => {
  try {
    const branchId = parsePositiveInt(req.params.id);
    if (!branchId) return res.status(400).json({ success: false, message: 'Chi nhánh không hợp lệ' });
    if (req.user.role !== 'admin') {
      const [membership, managedBranch] = await Promise.all([
        BranchMember.findOne({ where: { branch_id: branchId, user_id: req.user.id, is_active: true }, attributes: ['id'] }),
        Branch.findOne({ where: { id: branchId, manager_id: req.user.id }, attributes: ['id'] }),
      ]);
      if (!membership && !managedBranch) {
        return res.status(403).json({ success: false, message: 'Bạn không thuộc chi nhánh này' });
      }
    }
    const rows = await BranchMember.findAll({
      where: { branch_id: branchId, is_active: true },
      include: [{ model: User, attributes: ['id', 'full_name', 'email', 'phone', 'role'] }],
      order: [['member_role', 'ASC'], ['id', 'ASC']],
    });
    return res.json({ success: true, data: rows });
  } catch (error) {
    console.error('getBranchMembers error:', error);
    return res.status(500).json({ success: false, message: 'Không thể tải nhân sự chi nhánh' });
  }
};

export const upsertBranchMember = async (req, res) => {
  const transaction = await sequelize.transaction();
  try {
    const branchId = parsePositiveInt(req.params.id);
    const userId = parsePositiveInt(req.body.user_id);
    const memberRole = String(req.body.member_role || 'staff');
    if (!branchId || !userId || !['manager', 'staff', 'support'].includes(memberRole)) {
      await transaction.rollback();
      return res.status(400).json({ success: false, message: 'Nhân sự chi nhánh không hợp lệ' });
    }
    const [branch, user] = await Promise.all([
      Branch.findByPk(branchId, { transaction }),
      User.findByPk(userId, { transaction }),
    ]);
    if (!branch) {
      await transaction.rollback();
      return res.status(404).json({ success: false, message: 'Không tìm thấy chi nhánh' });
    }
    if (!user || !['admin', 'staff', 'manager'].includes(user.role)) {
      await transaction.rollback();
      return res.status(400).json({ success: false, message: 'Tài khoản không phải nhân sự hợp lệ' });
    }
    const [member, created] = await BranchMember.findOrCreate({
      where: { branch_id: branchId, user_id: userId },
      defaults: { branch_id: branchId, user_id: userId, member_role: memberRole, is_active: true },
      transaction,
    });
    if (!created) await member.update({ member_role: memberRole, is_active: true }, { transaction });
    const conversations = await Conversation.findAll({
      where: { branch_id: branchId, is_closed: false },
      attributes: ['id'],
      raw: true,
      transaction,
    });
    for (const conversation of conversations) {
      const [participant, participantCreated] = await ConversationParticipant.findOrCreate({
        where: { conversation_id: conversation.id, user_id: userId },
        defaults: { conversation_id: conversation.id, user_id: userId },
        transaction,
      });
      if (!participantCreated && participant.left_at) {
        await participant.update({ left_at: null, joined_at: new Date() }, { transaction });
      }
    }
    await transaction.commit();
    return res.json({ success: true, data: member, message: 'Đã cập nhật nhân sự chi nhánh' });
  } catch (error) {
    await transaction.rollback();
    console.error('upsertBranchMember error:', error);
    return res.status(500).json({ success: false, message: 'Không thể cập nhật nhân sự chi nhánh' });
  }
};

export const removeBranchMember = async (req, res) => {
  const transaction = await sequelize.transaction();
  try {
    const branchId = parsePositiveInt(req.params.id);
    const userId = parsePositiveInt(req.params.userId);
    if (!branchId || !userId) {
      await transaction.rollback();
      return res.status(400).json({ success: false, message: 'Nhân sự chi nhánh không hợp lệ' });
    }
    const member = await BranchMember.findOne({
      where: { branch_id: branchId, user_id: userId, is_active: true },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!member) {
      await transaction.rollback();
      return res.status(404).json({ success: false, message: 'Không tìm thấy nhân sự chi nhánh' });
    }
    await member.update({ is_active: false }, { transaction });
    const conversations = await Conversation.findAll({
      where: { branch_id: branchId, is_closed: false },
      attributes: ['id'],
      raw: true,
      transaction,
    });
    if (conversations.length) {
      await ConversationParticipant.update(
        { left_at: new Date() },
        {
          where: {
            user_id: userId,
            conversation_id: { [Op.in]: conversations.map((conversation) => conversation.id) },
            left_at: null,
          },
          transaction,
        }
      );
    }
    await transaction.commit();
    return res.json({ success: true, message: 'Đã gỡ nhân sự khỏi chi nhánh' });
  } catch (error) {
    await transaction.rollback();
    console.error('removeBranchMember error:', error);
    return res.status(500).json({ success: false, message: 'Không thể gỡ nhân sự chi nhánh' });
  }
};
