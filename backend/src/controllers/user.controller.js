import { Product, Referral } from "../models/index.js";
import {
  Rank,
  User,
  UserSales,
  Wallet,
  CommissionLog,
  ProductTransfer,
  ProductService,
  Order,
  Transaction,
  Banking,
  Document,
} from "../models/index.js";
import { RankCondition } from "../models/index.js";
import { ReferralService } from "../services/ReferralService.js";
import { logAudit, clientIp } from "../helpers/auditLogger.js";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { Op, col, fn, where as sequelizeWhere } from "sequelize";
import { sequelize } from "../config/database.js";
import Common from "../helpers/Common.js";
import EmailService from "../services/EmailService.js";
import FirebaseSMSService from "../services/FirebaseSMSService.js";
import ZaloZnsService from "../services/ZaloZnsService.js";
import { createPhoneOtp, verifyPhoneOtp } from "../services/PhoneOtpService.js";
import QRCode from "qrcode";
import { PERMISSION_KEYS, PERMISSION_GROUPS, DEFAULT_PERMISSIONS, getEffectivePermissions } from "../config/permissions.js";

const parseAddressInput = (value) => {
  if (value === undefined || value === null || value === '') return [];
  if (Array.isArray(value)) return value;
  if (typeof value === 'object') return [value];
  if (typeof value !== 'string') return null;

  try {
    const parsed = JSON.parse(value);
    if (Array.isArray(parsed)) return parsed;
    if (parsed && typeof parsed === 'object') return [parsed];
    return null;
  } catch {
    return null;
  }
};

const parsePositiveInt = (value, fallback = null) => {
  const number = Number(value);
  return Number.isInteger(number) && number > 0 ? number : fallback;
};

const normalizeEmailInput = (value) => String(value || '').trim().toLowerCase();

const isValidEmailInput = (value) => {
  const email = normalizeEmailInput(value);
  if (!email || email.length > 254) return false;
  if (email.includes('..')) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
};

const normalizeReferralCode = (value) => {
  if (typeof value !== 'string') return '';
  return value.trim().toUpperCase();
};

const findUserByReferralCode = async (value) => {
  const normalizedReferralCode = normalizeReferralCode(value);
  if (!normalizedReferralCode) return null;

  return User.findOne({
    where: sequelizeWhere(fn('UPPER', col('referral_code')), normalizedReferralCode),
  });
};

const resolveReferralUser = async (value, context = 'register') => {
  const normalizedReferralCode = normalizeReferralCode(value);
  if (!normalizedReferralCode) return { referralUser: null, referralCode: '' };

  const referralUser = await findUserByReferralCode(normalizedReferralCode);
  if (!referralUser) {
    console.warn(`[${context}] Ignoring unknown referral code: ${normalizedReferralCode}`);
    return { referralUser: null, referralCode: normalizedReferralCode };
  }

  return { referralUser, referralCode: normalizedReferralCode };
};

const parsePagination = (query, defaultLimit = 10) => {
  const page = parsePositiveInt(query.page, 1);
  const limit = Math.min(parsePositiveInt(query.limit, defaultLimit), 100);
  return { page, limit, offset: (page - 1) * limit };
};

const parsePaginationByKeys = (query, pageKey, limitKey, defaultLimit = 10) => {
  const page = parsePositiveInt(query[pageKey], 1);
  const limit = Math.min(parsePositiveInt(query[limitKey], defaultLimit), 100);
  return { page, limit, offset: (page - 1) * limit };
};

export const getInvitedUsers = async (req, res) => {
  try {
    const referrerId = req.user.id;
    const referrals = await Referral.findAll({
      where: { referrer_id: referrerId, level: 1 },
    });
    const referredIds = referrals.map((r) => r.referred_id);
    if (referredIds.length === 0) {
      return res.json({ success: true, data: [] });
    }
    const users = await User.findAll({
      where: { id: referredIds, is_active: true },
      attributes: [
        "id",
        "full_name",
        "created_at",
        "avatar_url",
        "rank_id",
      ],
    });

    const { UserSales, CommissionLog } = await import("../models/index.js");
    const result = [];
    for (const user of users) {
      const totalRevenue =
        (await UserSales.sum("amount", {
          where: {
            user_id: user.id,
            type: "purchase",
          },
        })) || 0;

      const totalCommission =
        (await CommissionLog.sum("amount", {
          where: {
            from_user_id: user.id,
            to_user_id: referrerId,
          },
        })) || 0;

      result.push({
        ...user.toJSON(),
        total_revenue: totalRevenue,
        total_commission: totalCommission,
      });
    }
    res.json({ success: true, data: result });
  } catch (error) {
    console.error("Get invited users error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi lấy danh sách user đã mời",
    });
  }
};

export const getAllDownlineUsers = async (req, res) => {
  try {
    const currentUserId = req.user.id;
    
    const getDownlineRecursive = async (userId, currentLevel = 1, maxLevel = 100) => {
      if (currentLevel > maxLevel) {
        return [];
      }

      const directReferrals = await User.findAll({
        where: { referred_by: userId },
        attributes: [
          "id",
          "full_name",
          "created_at",
          "avatar_url",
          "rank_id",
          "is_active",
          "referred_by",
        ],
      });

      if (directReferrals.length === 0) {
        return [];
      }

      const usersWithLevel = directReferrals.map(user => ({
        ...user.toJSON(),
        level: currentLevel,
      }));

      const childrenDownlines = await Promise.all(
        directReferrals.map(async (user) => {
          return await getDownlineRecursive(user.id, currentLevel + 1, maxLevel);
        })
      );

      return [...usersWithLevel, ...childrenDownlines.flat()];
    };

    const allDownline = await getDownlineRecursive(currentUserId);

    const stats = {
      total_downline: allDownline.length,
      by_level: {},
    };

    allDownline.forEach((user) => {
      if (!stats.by_level[user.level]) {
        stats.by_level[user.level] = 0;
      }
      stats.by_level[user.level]++;
    });

    res.json({
      success: true,
      data: {
        downline_users: allDownline,
        statistics: stats,
      },
    });
  } catch (error) {
    console.error("Get all downline users error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi lấy danh sách downline",
    });
  }
};

const maskFullName = (value) => {
  const tokens = String(value || "").trim().split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return "***";
  if (tokens.length === 1) {
    const t = tokens[0];
    return t.length <= 1 ? t : `${t[0]}**`;
  }
  const first = tokens[0];
  const last = tokens[tokens.length - 1];
  const middle = tokens.slice(1, -1).map((t) => (t ? `${t[0]}**` : "**"));
  return [first, ...middle, last].join(" ");
};
const maskPhone = (value) => {
  const s = String(value || "").trim();
  if (!s) return "";
  if (s.length <= 7) return `${s[0]}***`;
  return `${s.slice(0, 4)}***${s.slice(-3)}`;
};

export const getMyInvitedFriends = async (req, res) => {
  try {
    const currentUserId = req.user.id;
    const MAX_LEVEL = 3;
    const friends = [];

    const visit = async (userId, level) => {
      if (level > MAX_LEVEL) return;
      const children = await User.findAll({
        where: { referred_by: userId, is_active: true },
        attributes: ["id", "full_name", "phone", "created_at"],
        order: [["created_at", "ASC"]],
      });
      for (const child of children) {
        friends.push({
          level,
          name: maskFullName(child.full_name),
          phone: maskPhone(child.phone),
          joined_at: child.created_at,
        });
        await visit(child.id, level + 1);
      }
    };

    await visit(currentUserId, 1);

    const byLevel = { 1: 0, 2: 0, 3: 0 };
    friends.forEach((f) => { byLevel[f.level] = (byLevel[f.level] || 0) + 1; });

    return res.json({
      success: true,
      data: {
        friends,
        statistics: { total: friends.length, by_level: byLevel },
      },
    });
  } catch (error) {
    console.error("getMyInvitedFriends error:", error);
    return res.status(500).json({
      success: false,
      message: "Lỗi server khi lấy danh sách bạn bè đã mời",
    });
  }
};

export const adminCreateSubUser = async (req, res) => {
  try {
    if (req.user.role !== "admin") {
      return res
        .status(403)
        .json({ success: false, message: "Bạn không có quyền truy cập." });
    }
    const parentId = parsePositiveInt(req.params.parentId);
    if (!parentId) {
      return res.status(400).json({ success: false, message: "parentId không hợp lệ." });
    }
    const { full_name, email, password, pin, address } = req.body;
    if (!full_name || !email || !password || !pin) {
      return res
        .status(400)
        .json({ success: false, message: "Vui lòng nhập đầy đủ thông tin." });
    }
    const count = await User.count({ where: { parent_id: parentId } });
    if (count >= 5) {
      return res.status(400).json({
        success: false,
        message: "User này chỉ được tạo tối đa 5 tài khoản con.",
      });
    }
    const existingUser = await User.findOne({ where: { email } });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: "Email đã được sử dụng cho tài khoản con.",
      });
    }
    const salt = await bcrypt.genSalt(10);
    const hashedPin = await bcrypt.hash(pin, salt);

    let addressData = [];
    if (address) {
      addressData = parseAddressInput(address);
      if (!addressData) {
        return res.status(400).json({
          success: false,
          message: "address không đúng định dạng JSON array",
        });
      }
    }

    const subUser = await User.create({
      full_name,
      email,
      password,
      pin: hashedPin,
      parent_id: parentId,
      role: "user",
      is_active: true,
      address: addressData,
    });
    try {
      await Wallet.create({
        user_id: subUser.id,
        balance: 0,
        currency: "VND",
        is_active: true,
      });
    } catch (walletError) {
    }

    try {
      const emailResult = await EmailService.sendRegistrationOTP(
        email,
        full_name
      );
      if (!emailResult.success) {
        console.error(
          "Gửi email xác thực cho user con thất bại:",
          emailResult.message
        );
      }
    } catch (emailError) {
      console.error("Lỗi khi gửi email xác thực cho user con:", emailError);
    }

    return res.status(201).json({
      success: true,
      message: "Tạo tài khoản con thành công. Đã gửi email xác thực.",
      data: {
        id: subUser.id,
        full_name: subUser.full_name,
        email: subUser.email,
        parent_id: subUser.parent_id,
      },
    });
  } catch (error) {
    console.error("Admin create sub user error:", error);
    return res
      .status(500)
      .json({ success: false, message: "Lỗi server khi tạo tài khoản con." });
  }
};

export const getAllSubUsers = async (req, res) => {
  try {
    if (req.user.role !== "admin") {
      return res
        .status(403)
        .json({ success: false, message: "Bạn không có quyền truy cập." });
    }
    const { page, limit, offset } = parsePagination(req.query);
    const whereClause = {};
    if (search) {
      whereClause[Op.or] = [
        { full_name: { [Op.like]: `%${search}%` } },
        { email: { [Op.like]: `%${search}%` } },
      ];
    }
    if (parent_id) {
      const parentId = parsePositiveInt(parent_id);
      if (!parentId) {
        return res.status(400).json({ success: false, message: "parent_id không hợp lệ." });
      }
      whereClause.parent_id = parentId;
    }
    const { count, rows } = await User.findAndCountAll({
      where: whereClause,
      limit,
      offset,
      order: [["created_at", "DESC"]],
    });
    res.json({
      success: true,
      data: {
        sub_users: rows,
        pagination: {
          currentPage: page,
          totalPages: Math.ceil(count / limit),
          totalItems: count,
          itemsPerPage: limit,
        },
      },
    });
  } catch (error) {
    console.error("Get all sub users error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi lấy danh sách tài khoản con.",
    });
  }
};

export const getSubUserById = async (req, res) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: "ID tài khoản con không hợp lệ." });
    }
    const user = await User.findByPk(id);
    if (!user) {
      return res
        .status(404)
        .json({ success: false, message: "Không tìm thấy tài khoản con." });
    }
    res.json({
      success: true,
      data: {
        id: user.id,
        full_name: user.full_name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        gender: user.gender,
        dob: user.dob,
        address: user.address || [],
        bio: user.bio,
        avatar_url: user.avatar_url,
        updated_at: user.updated_at,
      },
    });
  } catch (error) {
    console.error("Get sub user by id error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi lấy chi tiết tài khoản con.",
    });
  }
};

export const updateSubUser = async (req, res) => {
  try {
    if (req.user.role !== "admin") {
      return res
        .status(403)
        .json({ success: false, message: "Bạn không có quyền truy cập." });
    }
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: "ID tài khoản con không hợp lệ." });
    }
    const { full_name, email, password, pin, is_active, address } = req.body;
    const subUser = await User.findByPk(id);
    if (!subUser) {
      return res
        .status(404)
        .json({ success: false, message: "Không tìm thấy tài khoản con." });
    }
    const updateData = {};
    if (full_name) updateData.full_name = full_name;
    if (email) updateData.email = email;
    if (password) updateData.password = password;
    if (pin) {
      const salt = await bcrypt.genSalt(10);
      updateData.pin = await bcrypt.hash(pin, salt);
    }
    if (typeof is_active === "boolean") updateData.is_active = is_active;
    if (address) {
      const parsedAddress = parseAddressInput(address);
      if (!parsedAddress) {
        return res.status(400).json({
          success: false,
          message: "address không đúng định dạng JSON array",
        });
      }
      updateData.address = parsedAddress;
    }
    await subUser.update(updateData);
    res.json({
      success: true,
      message: "Cập nhật tài khoản con thành công",
      data: {
        id: subUser.id,
        full_name: subUser.full_name,
        email: subUser.email,
        role: subUser.role,
        phone: subUser.phone,
        gender: subUser.gender,
        dob: subUser.dob,
        address: subUser.address || [],
        bio: subUser.bio,
        avatar_url: subUser.avatar_url,
        updated_at: subUser.updated_at,
      },
    });
  } catch (error) {
    console.error("Update sub user error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi cập nhật tài khoản con.",
    });
  }
};

export const deleteSubUser = async (req, res) => {
  try {
    if (req.user.role !== "admin") {
      return res
        .status(403)
        .json({ success: false, message: "Bạn không có quyền truy cập." });
    }
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: "ID tài khoản con không hợp lệ." });
    }
    const subUser = await User.findByPk(id);
    if (!subUser) {
      return res
        .status(404)
        .json({ success: false, message: "Không tìm thấy tài khoản con." });
    }
    await subUser.destroy();
    res.json({ success: true, message: "Xóa tài khoản con thành công" });
  } catch (error) {
    console.error("Delete sub user error:", error);
    res
      .status(500)
      .json({ success: false, message: "Lỗi server khi xóa tài khoản con." });
  }
};

export const changePin = async (req, res) => {
  try {
    const { old_pin, new_pin } = req.body;
    if (!old_pin || !new_pin) {
      return res.status(400).json({
        success: false,
        message: "Vui lòng nhập đủ mã PIN cũ và mới.",
      });
    }
    const user = await User.scope("withPin").findOne({
      where: { id: req.user.id, is_active: true },
    });
    if (!user || !user.pin) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy user hoặc chưa thiết lập mã PIN.",
      });
    }
    const isValid = await bcrypt.compare(old_pin, user.pin);
    if (!isValid) {
      return res
        .status(401)
        .json({ success: false, message: "Mã PIN cũ không đúng." });
    }
    const salt = await bcrypt.genSalt(10);
    const hashedPin = await bcrypt.hash(new_pin, salt);
    await user.update({ pin: hashedPin });
    return res.json({ success: true, message: "Đổi mã PIN thành công." });
  } catch (error) {
    console.error("Change PIN error:", error);
    return res
      .status(500)
      .json({ success: false, message: "Lỗi server khi đổi mã PIN." });
  }
};

export const changePassword = async (req, res) => {
  try {
    const { old_password, new_password, confirm_password } = req.body;

    if (!new_password || !confirm_password) {
      return res.status(400).json({
        success: false,
        message: "Vui lòng nhập mật khẩu mới và xác nhận mật khẩu",
      });
    }

    if (new_password !== confirm_password) {
      return res.status(400).json({
        success: false,
        message: "Mật khẩu mới không khớp",
      });
    }

    if (String(new_password).length < 6) {
      return res.status(400).json({
        success: false,
        message: "Mật khẩu mới phải có ít nhất 6 ký tự",
      });
    }

    const user = await User.scope("withPassword").findOne({
      where: { id: req.user.id, is_active: true },
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy người dùng",
      });
    }

    const hasPassword = !!user.password;

    if (hasPassword) {
      if (!old_password) {
        return res.status(400).json({
          success: false,
          message: "Vui lòng nhập mật khẩu hiện tại",
        });
      }
      const isValid = await bcrypt.compare(old_password, user.password);
      if (!isValid) {
        return res.status(401).json({
          success: false,
          message: "Mật khẩu hiện tại không đúng.",
        });
      }
      if (old_password === new_password) {
        return res.status(400).json({
          success: false,
          message: "Mật khẩu mới không được trùng với mật khẩu hiện tại.",
        });
      }
    }

    await user.update({ password: new_password, updated_at: new Date() });

    return res.json({
      success: true,
      message: hasPassword
        ? "Thay đổi mật khẩu thành công."
        : "Thiết lập mật khẩu thành công.",
    });
  } catch (error) {
    console.error("Change password error:", error);
    return res
      .status(500)
      .json({ success: false, message: "Lỗi server khi đổi mật khẩu." });
  }
};

export const verifyPin = async (req, res) => {
  try {
    const { pin } = req.body;
    if (!pin) {
      return res
        .status(400)
        .json({ success: false, message: "Vui lòng nhập mã PIN." });
    }
    const user = await User.scope("withPin").findOne({
      where: { id: req.user.id, is_active: true },
    });
    if (!user || !user.pin) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy user hoặc chưa thiết lập mã PIN.",
      });
    }
    const isValid = await bcrypt.compare(pin, user.pin);
    if (!isValid) {
      return res
        .status(401)
        .json({ success: false, message: "Mã PIN không đúng." });
    }
    return res.json({ success: true, message: "Xác thực mã PIN thành công." });
  } catch (error) {
    console.error("Verify PIN error:", error);
    return res
      .status(500)
      .json({ success: false, message: "Lỗi server khi xác thực mã PIN." });
  }
};

export const sendPasswordResetOTP = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        success: false,
        message: "Vui lòng điền email",
      });
    }

    const user = await User.findOne({
      where: {
        email,
        is_active: true,
      },
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy tài khoản với email này",
      });
    }

    const result = await EmailService.sendPasswordResetOTP(
      email,
      user.full_name
    );

    if (result.success) {
      res.json({
        success: true,
        message: "Gửi mã OTP thành công. Vui lòng kiểm tra email",
        data: {
          email: result.data.email,
          expiryTime: result.data.expiryTime,
        },
      });
    } else {
      res.status(500).json({
        success: false,
        message: result.message,
      });
    }
  } catch (error) {
    console.error("Send password reset OTP error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi gửi OTP",
    });
  }
};

export const verifyPasswordResetOTP = async (req, res) => {
  try {
    const { email, otp, new_password, confirm_password } = req.body;

    if (!email || !otp || !new_password || !confirm_password) {
      return res.status(400).json({
        success: false,
        message: "Vui lòng điền đầy đủ thông tin",
      });
    }

    if (new_password !== confirm_password) {
      return res.status(400).json({
        success: false,
        message: "Mật khẩu không khớp",
      });
    }

    const otpResult = await EmailService.verifyOTP(email, otp);
    if (!otpResult.success) {
      return res.status(400).json({
        success: false,
        message: otpResult.message,
      });
    }

    const user = await User.findOne({
      where: {
        email,
        is_active: true,
      },
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy tài khoản",
      });
    }

    await user.update({
      password: new_password,
      updated_at: new Date(),
    });

    res.json({
      success: true,
      message: "Đặt lại mật khẩu thành công",
    });
  } catch (error) {
    console.error("Verify password reset OTP error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi xác thực OTP và đặt lại mật khẩu",
    });
  }
};

export const verifyEmailOTP = async (req, res) => {
  try {
    const { email: rawEmail, otp } = req.body;
    const email = normalizeEmailInput(rawEmail);

    if (!email || !otp) {
      return res.status(400).json({
        success: false,
        message: "Vui lòng điền email và mã OTP",
      });
    }

    if (!isValidEmailInput(email)) {
      return res.status(400).json({
        success: false,
        message: "Email không đúng định dạng",
      });
    }

    const otpResult = await EmailService.verifyOTP(email, otp);
    if (!otpResult.success) {
      return res.status(400).json({
        success: false,
        message: otpResult.message,
      });
    }

    let user;
    let referralRewardGranted = false;
    await sequelize.transaction(async (transaction) => {
      user = await User.findOne({
        where: {
          email,
          is_active: true,
        },
        transaction,
        lock: transaction.LOCK.UPDATE,
      });
      if (!user) {
        const error = new Error('VERIFY_EMAIL_USER_NOT_FOUND');
        error.code = 'VERIFY_EMAIL_USER_NOT_FOUND';
        throw error;
      }
      await user.update({
        is_verify_email: true,
        updated_at: new Date(),
      }, { transaction });
      if (user.referred_by) {
        const rewardResult = await ReferralService.grantSignupTimeReward(
          user.referred_by,
          user.id,
          transaction
        );
        referralRewardGranted = rewardResult.granted;
      }
    });
    if (referralRewardGranted) {
      ReferralService.notifySignupTimeReward(user.referred_by, user.id)
        .catch((error) => console.error('Referral reward notification failed:', error));
    }

    await EmailService.sendWelcomeEmail(
      email,
      user.full_name,
      user.referral_code
    );

    const token = jwt.sign(
      {
        id: user.id,
        email: user.email,
        role: user.role,
      },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || "365d" }
    );

    res.json({
      success: true,
      message: "Xác thực email thành công",
      data: {
        token,
        email: user.email,
        is_verify_email: true,
        user: {
          id: user.id,
          full_name: user.full_name,
          email: user.email,
          role: user.role,
          phone: user.phone,
          gender: user.gender,
          dob: user.dob,
          address: user.address || [],
          bio: user.bio,
          avatar_url: user.avatar_url,
          referral_code: user.referral_code,
          is_verify_email: true,
          rank_id: user.rank_id,
          created_at: user.created_at,
          updated_at: user.updated_at,
        },
      },
    });
  } catch (error) {
    console.error("Verify email OTP error:", error);
    if (error.code === 'VERIFY_EMAIL_USER_NOT_FOUND') {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy tài khoản",
      });
    }
    res.status(500).json({
      success: false,
      message: "Lỗi server khi xác thực email",
    });
  }
};

export const resendEmailVerification = async (req, res) => {
  try {
    const { email: rawEmail } = req.body;
    const email = normalizeEmailInput(rawEmail);

    if (!email) {
      return res.status(400).json({
        success: false,
        message: "Vui lòng điền email",
      });
    }

    if (!isValidEmailInput(email)) {
      return res.status(400).json({
        success: false,
        message: "Email không đúng định dạng",
      });
    }

    const user = await User.findOne({
      where: {
        email,
        is_active: true,
      },
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy tài khoản với email này",
      });
    }

    if (user.is_verify_email) {
      return res.status(400).json({
        success: false,
        message: "Email đã được xác thực",
      });
    }

    const result = await EmailService.sendRegistrationOTP(
      email,
      user.full_name
    );

    if (result.success) {
      res.json({
        success: true,
        message: "Gửi lại mã OTP xác thực thành công. Vui lòng kiểm tra email",
        data: {
          email: result.data.email,
          expiryTime: result.data.expiryTime,
        },
      });
    } else {
      res.status(500).json({
        success: false,
        message: result.message,
      });
    }
  } catch (error) {
    console.error("Resend email verification error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi gửi lại email xác thực",
    });
  }
};

export const getOTPStats = async (req, res) => {
  try {
    const stats = await EmailService.getOTPStats();

    res.json({
      success: true,
      data: stats,
    });
  } catch (error) {
    console.error("Get OTP stats error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi lấy thống kê OTP",
    });
  }
};

const normalizeDob = (value) => {
  if (value === undefined || value === null || value === '') return null;
  return Number.isNaN(Date.parse(value)) ? null : value;
};

export const register = async (req, res) => {
  try {
    const {
      full_name,
      email: rawEmail,
      password,
      confirm_password,
      phone,
      gender,
      dob,
      address,
      bio,
      referral_code,
    } = req.body;
    const email = normalizeEmailInput(rawEmail);
    const { referralUser: existingReferral } = await resolveReferralUser(referral_code, 'register');

    if (!full_name || !email || !password || !confirm_password) {
      return res.status(400).json({
        success: false,
        message: "Vui lòng điền đầy đủ thông tin",
      });
    }

    if (!isValidEmailInput(email)) {
      return res.status(400).json({
        success: false,
        message: "Email không đúng định dạng",
      });
    }

    if (password !== confirm_password) {
      return res.status(400).json({
        success: false,
        message: "Mật khẩu không khớp",
      });
    }

    const existingUser = await User.findOne({
      where: { email },
    });

    if (existingUser) {
      if (existingUser.is_verify_email) {
        return res.status(400).json({
          success: false,
          message: "Email đã được đăng ký và xác thực. Vui lòng đăng nhập.",
        });
      }

      await existingUser.destroy();
    }

    if (phone) {
      const existingPhone = await User.findOne({ where: { phone } });
      if (existingPhone) {
        return res.status(400).json({
          success: false,
          message: "Số điện thoại đã được sử dụng",
        });
      }
    }

    let referralCode;
    try {
      referralCode = await Common.generateUniqueReferralCode(User);
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: 'Internal server error',
      });
    }

    const rank = await Rank.findOne({ where: { level: 1 } });
    if (!rank) {
      return res.status(500).json({
        success: false,
        message: "Không tìm thấy cấp bậc mặc định.",
      });
    }

    let addressData = [];
    if (address) {
      addressData = parseAddressInput(address);
      if (!addressData) {
        return res.status(400).json({
          success: false,
          message: "address không đúng định dạng JSON array",
        });
      }
    }

    const userData = {
      full_name,
      email,
      password,
      phone: phone || null,
      gender,
      dob: normalizeDob(dob),
      address: addressData,
      bio,
      role: "user",
      is_verify_email: false,
      is_approve_by_admin: true,
      referral_code: referralCode,
      referred_by: existingReferral ? existingReferral.id : null,
      rank_id: rank.id,
      register_by: "email",
    };

    let user;
    await sequelize.transaction(async (t) => {
      user = await User.create(userData, { transaction: t });
      if (existingReferral) {
        await ReferralService.createReferral(existingReferral.id, user.id, t);
      }
      await Wallet.create({
        user_id: user.id,
        balance: 0,
        currency: "VND",
        is_active: true,
      }, { transaction: t });
    });
    console.log("User + referral + wallet created atomically for user:", user.id);

    const emailResult = await EmailService.sendRegistrationOTP(
      email,
      full_name
    );

    if (!emailResult.success) {
      console.error("Failed to send verification email:", emailResult.message);
      return res.status(500).json({
        success: false,
        message: emailResult.message || "Không thể gửi email xác thực. Vui lòng kiểm tra lại email hoặc thử lại sau.",
        data: {
          email,
          email_sent: false,
          email_message: emailResult.message,
        },
      });
    }

    res.status(201).json({
      success: true,
      message:
        "Đăng ký thành công. Vui lòng kiểm tra email để xác thực tài khoản.",
      data: {
        user: {
          id: user.id,
          full_name: user.full_name,
          email: user.email,
          role: user.role,
          phone: user.phone,
          gender: user.gender,
          dob: user.dob,
          address: user.address || [],
          referral_code: user.referral_code,
          is_verify_email: user.is_verify_email,
          rank_id: user.rank_id,
          created_at: user.created_at,
        },
        email_sent: emailResult.success,
        email_message: emailResult.message,
      },
    });
  } catch (error) {
    console.error("Register error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi đăng ký",
    });
  }
};

export const login = async (req, res) => {
  try {
    const { email: rawEmail, password } = req.body;
    const email = normalizeEmailInput(rawEmail);

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Vui lòng điền email và mật khẩu",
      });
    }

    if (!isValidEmailInput(email)) {
      return res.status(400).json({
        success: false,
        message: "Email không đúng định dạng",
      });
    }

    const user = await User.scope("withPassword").findOne({ where: { email } });
    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Email hoặc mật khẩu không đúng",
      });
    }

    if (user.is_deleted) {
      return res.status(403).json({
        success: false,
        message:
          "Tài khoản của bạn đã bị xóa. Vui lòng liên hệ quản trị viên.",
      });
    }

    if (!user.is_active) {
      return res.status(403).json({
        success: false,
        message:
          "Tài khoản của bạn đã bị khóa. Vui lòng liên hệ quản trị viên.",
      });
    }

    if (user.is_approve_by_admin === false) {
      return res.status(403).json({
        success: false,
        message:
          "Tài khoản của bạn đang chờ được phê duyệt bởi quản trị viên. Vui lòng liên hệ quản trị viên.",
      });
    }

    if (!password || !user.password) {
      return res.status(401).json({
        success: false,
        message: "Email hoặc mật khẩu không đúng",
      });
    }

    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) {
      return res.status(401).json({
        success: false,
        message: "Email hoặc mật khẩu không đúng",
      });
    }

    if (user.role === "user" && !user.is_verify_email) {
      const emailResult = await EmailService.sendRegistrationOTP(
        email,
        user.full_name
      );

      if (!emailResult.success) {
        return res.status(500).json({
          success: false,
          message: emailResult.message || "Không thể gửi OTP xác thực email. Vui lòng thử lại sau.",
          to_verify_otp: false,
          data: {
            email,
            is_verify_email: false,
            email_sent: false,
            email_message: emailResult.message,
          },
        });
      }

      return res.status(400).json({
        success: false,
        message:
          "Tài khoản đã được tạo nhưng chưa xác thực email. Chúng tôi đã gửi lại mã OTP xác thực.",
        to_verify_otp: true,
        data: {
          email: email,
          is_verify_email: false,
          email_sent: emailResult.success,
          email_message: emailResult.message,
        },
      });
    }

    const token = jwt.sign(
      {
        id: user.id,
        email: user.email,
        role: user.role,
      },
      process.env.JWT_SECRET,
      { expiresIn: "365d" }
    );

    logAudit('auth.login', user.id, `user:${user.id}`, { method: 'email', ip: clientIp(req) });

    res.json({
      success: true,
      message: "Đăng nhập thành công",
      data: {
        token,
        user: {
          id: user.id,
          full_name: user.full_name,
          email: user.email,
          role: user.role,
          phone: user.phone,
          gender: user.gender,
          dob: user.dob,
          address: user.address || [],
          avatar_url: user.avatar_url,
          referral_code: user.referral_code,
          is_verify_email: user.is_verify_email,
          rank_id: user.rank_id,
          created_at: user.created_at,
        },
      },
    });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi đăng nhập",
    });
  }
};

const SIGNATURE_MAX_CHARS = 1_500_000;

export const getMySignature = async (req, res) => {
  try {
    const user = await User.findByPk(req.user.id, { attributes: ["id", "signature_image"] });
    if (!user) return res.status(404).json({ success: false, message: "Không tìm thấy người dùng" });
    return res.json({ success: true, data: { signature_image: user.signature_image || null } });
  } catch (error) {
    console.error("getMySignature error:", error);
    return res.status(500).json({ success: false, message: "Lỗi máy chủ" });
  }
};

export const updateMySignature = async (req, res) => {
  try {
    const { signature } = req.body || {};
    if (!signature || typeof signature !== "string") {
      return res.status(400).json({ success: false, message: "Thiếu dữ liệu chữ ký" });
    }
    if (!/^data:image\/(png|jpe?g);base64,/.test(signature)) {
      return res.status(400).json({ success: false, message: "Chữ ký phải là ảnh PNG/JPEG (data URI base64)" });
    }
    if (signature.length > SIGNATURE_MAX_CHARS) {
      return res.status(413).json({ success: false, message: "Ảnh chữ ký quá lớn (tối đa ~1MB)" });
    }
    await User.update({ signature_image: signature }, { where: { id: req.user.id } });
    return res.json({ success: true, message: "Đã lưu chữ ký", data: { signature_image: signature } });
  } catch (error) {
    console.error("updateMySignature error:", error);
    return res.status(500).json({ success: false, message: "Lỗi máy chủ" });
  }
};

export const deleteMySignature = async (req, res) => {
  try {
    await User.update({ signature_image: null }, { where: { id: req.user.id } });
    return res.json({ success: true, message: "Đã xoá chữ ký" });
  } catch (error) {
    console.error("deleteMySignature error:", error);
    return res.status(500).json({ success: false, message: "Lỗi máy chủ" });
  }
};

export const setMyReferralCode = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const me = await User.findByPk(req.user.id, { transaction: t });
    if (!me) {
      await t.rollback();
      return res.status(404).json({ success: false, message: "Không tìm thấy người dùng" });
    }
    if (me.referred_by) {
      await t.rollback();
      return res.status(400).json({
        success: false,
        message:
          "Bạn đã có người giới thiệu và không thể thay đổi. Vui lòng liên hệ quản trị viên nếu cần chỉnh sửa.",
      });
    }
    const { referralUser } = await resolveReferralUser(req.body.referral_code, "set-referral");
    if (!referralUser) {
      await t.rollback();
      return res.status(400).json({ success: false, message: "Mã giới thiệu không tồn tại" });
    }
    if (Number(referralUser.id) === Number(me.id)) {
      await t.rollback();
      return res.status(400).json({ success: false, message: "Không thể tự giới thiệu chính mình" });
    }
    if (await ReferralService.isInDownline(me.id, referralUser.id, t)) {
      await t.rollback();
      return res.status(400).json({
        success: false,
        message: "Người giới thiệu không hợp lệ (đang thuộc tuyến dưới của bạn)",
      });
    }
    await me.update({ referred_by: referralUser.id, parent_id: referralUser.id }, { transaction: t });
    await ReferralService.rebuildSubtree(me.id, t);
    await t.commit();
    logAudit("referral.self_set", me.id, `user:${me.id}`, {
      referrer_id: referralUser.id,
      ip: clientIp(req),
    });
    return res.json({
      success: true,
      message: "Đã cập nhật người giới thiệu",
      data: {
        referred_by: referralUser.id,
        referrer_name: referralUser.full_name,
        referrer_code: referralUser.referral_code,
      },
    });
  } catch (error) {
    await t.rollback();
    console.error("setMyReferralCode error:", error);
    return res.status(500).json({ success: false, message: "Lỗi server khi cập nhật mã giới thiệu" });
  }
};

export const getProfile = async (req, res) => {
  try {
    const user = await User.findOne({
      where: { id: req.user.id, is_active: true },
      attributes: [
        "id",
        "full_name",
        "email",
        "role",
        "phone",
        "gender",
        "dob",
        "address",
        "bio",
        "avatar_url",
        "referral_code",
        "referred_by",
        "wallet_id",
        "rank_id",
        "agent_role",
        "register_by",
        "permissions",
        "password",
      ],
      include: [
        { model: Rank, as: "rank" },
        { model: Wallet, as: "wallet" },
        { model: UserSales },
      ],
    });

    if (!user) {
      return res
        .status(404)
        .json({ success: false, message: "Không tìm thấy người dùng" });
    }

    let nextRankCondition = null;
    let nextRank = null;
    if (user.rank_id) {
      const currentRank = await Rank.findByPk(user.rank_id);
      if (currentRank) {
        nextRank = await Rank.findOne({
          where: { level: currentRank.level + 1 },
        });
        if (nextRank) {
          nextRankCondition = await RankCondition.findOne({
            where: { rank: nextRank.level },
          });
        }
      }
    }

    let currentPersonalSales = 0;
    if (user.UserSales && Array.isArray(user.UserSales)) {
      currentPersonalSales = user.UserSales.reduce(
        (sum, sale) => sum + Number(sale.amount || 0),
        0
      );
    }

    let teamSales = 0;
    try {
      const referrals = await Referral.findAll({
        where: { referrer_id: req.user.id, level: 1 },
      });
      const referredIds = referrals.map((r) => r.referred_id);

      if (referredIds.length > 0) {
        const teamSalesData = await UserSales.sum("amount", {
          where: {
            user_id: referredIds,
            type: "purchase",
          },
        });
        teamSales = teamSalesData || 0;
      }
    } catch (error) {
      console.error("Error calculating team sales:", error);
    }

    let remainingPersonalSales = null;
    if (nextRankCondition) {
      remainingPersonalSales =
        nextRankCondition.required_personal_sales - currentPersonalSales;
      if (remainingPersonalSales < 0) remainingPersonalSales = 0;
    }

    const userJson = user.toJSON();
    const hasPassword = !!userJson.password;
    delete userJson.password;
    let referrer = null;
    if (userJson.referred_by) {
      const r = await User.findByPk(userJson.referred_by, {
        attributes: ["id", "full_name", "referral_code"],
      });
      if (r) referrer = { id: r.id, full_name: r.full_name, referral_code: r.referral_code };
    }
    res.json({
      success: true,
      data: {
        ...userJson,
        has_password: hasPassword,
        can_set_referral: !userJson.referred_by,
        referrer,
        effectivePermissions: getEffectivePermissions(user),
        next_rank_condition: nextRankCondition
          ? {
            ...nextRankCondition.toJSON(),
            next_rank_name: nextRank && nextRank.name ? nextRank.name : null,
          }
          : null,
        remaining_personal_sales: remainingPersonalSales,
        personal_sales: currentPersonalSales,
        team_sales: teamSales,
      },
    });
  } catch (error) {
    console.error("Get profile error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi lấy thông tin profile",
    });
  }
};

export const createSubUser = async (req, res) => {
  try {
    const parentId = req.user.id;
    const { full_name, email, password, pin, address } = req.body;
    if (!full_name || !email || !password || !pin) {
      return res
        .status(400)
        .json({ success: false, message: "Vui lòng nhập đầy đủ thông tin." });
    }
    const count = await User.count({ where: { parent_id: parentId } });
    if (count >= 5) {
      return res.status(400).json({
        success: false,
        message: "Bạn chỉ được tạo tối đa 5 tài khoản con.",
      });
    }
    const existingUser = await User.findOne({ where: { email } });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: "Email đã được sử dụng cho tài khoản con.",
      });
    }
    const salt = await bcrypt.genSalt(10);
    const hashedPin = await bcrypt.hash(pin, salt);

    let addressData = [];
    if (address) {
      addressData = parseAddressInput(address);
      if (!addressData) {
        return res.status(400).json({
          success: false,
          message: "address không đúng định dạng JSON array",
        });
      }
    }

    const subUser = await User.create({
      full_name,
      email,
      password,
      pin: hashedPin,
      parent_id: parentId,
      role: "user",
      is_active: true,
      address: addressData,
    });

    try {
      await Wallet.create({
        user_id: subUser.id,
        balance: 0,
        currency: "VND",
        is_active: true,
      });
      console.log("Wallet created successfully for sub-user:", subUser.id);
    } catch (walletError) {
      console.error(
        "Failed to create wallet for sub-user:",
        subUser.id,
        walletError
      );
    }

    try {
      const emailResult = await EmailService.sendRegistrationOTP(
        email,
        full_name
      );
      if (!emailResult.success) {
        console.error(
          "Gửi email xác thực cho user con thất bại:",
          emailResult.message
        );
      }
    } catch (emailError) {
      console.error("Lỗi khi gửi email xác thực cho user con:", emailError);
    }

    return res.status(201).json({
      success: true,
      message: "Tạo tài khoản con thành công. Đã gửi email xác thực.",
      data: {
        id: subUser.id,
        full_name: subUser.full_name,
        email: subUser.email,
        parent_id: subUser.parent_id,
      },
    });
  } catch (error) {
    console.error("Create sub user error:", error);
    return res
      .status(500)
      .json({ success: false, message: "Lỗi server khi tạo tài khoản con." });
  }
};

export const updateProfile = async (req, res) => {
  try {
    const { full_name, phone, gender, dob, address, addresses, bio, email } =
      req.body;
    console.log("ssssssssssssssssssssssss", req.body);

    console.log("Received profile update data:", req.body);
    const user = await User.findOne({
      where: { id: req.user.id, is_active: true },
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy người dùng",
      });
    }

    if (user.register_by === "email" && email && email !== user.email) {
      return res.status(400).json({
        success: false,
        message: "Tài khoản đăng ký bằng email, không được phép đổi email.",
      });
    }
    if (user.register_by === "phone" && phone && phone !== user.phone) {
      return res.status(400).json({
        success: false,
        message:
          "Tài khoản đăng ký bằng số điện thoại, không được phép đổi số điện thoại.",
      });
    }

    if (phone && phone !== user.phone) {
      const existingPhone = await User.findOne({
        where: {
          phone,
          id: { [Op.ne]: req.user.id },
        },
      });
      if (existingPhone) {
        return res.status(400).json({
          success: false,
          message: "Số điện thoại đã được sử dụng",
        });
      }
    }
    if (email && email !== user.email) {
      const existingEmail = await User.findOne({
        where: {
          email,
          id: { [Op.ne]: req.user.id },
        },
      });
      if (existingEmail) {
        return res.status(400).json({
          success: false,
          message: "Email đã được sử dụng",
        });
      }
    }
    const updateData = { updated_at: new Date() };
    if (full_name) updateData.full_name = full_name;
    if (email) updateData.email = email;
    if (phone) updateData.phone = phone;
    if (gender) updateData.gender = gender;
    if (dob) updateData.dob = dob;
    if (typeof addresses !== "undefined") {
      if (addresses) {
        const parsedAddress = parseAddressInput(addresses);
        if (!parsedAddress) {
          return res.status(400).json({
            success: false,
            message: "addresses không đúng định dạng JSON array",
          });
        }
        updateData.address = parsedAddress;
      }
    } else if (typeof address !== "undefined") {
      if (address) {
        const parsedAddress = parseAddressInput(address);
        if (!parsedAddress) {
          return res.status(400).json({
            success: false,
            message: "address không đúng định dạng JSON array",
          });
        }
        updateData.address = parsedAddress;
      }
    }
    if (bio) updateData.bio = bio;

    if (req.file) {
      try {
        if (user.avatar_url && !Common.isDefaultAvatar(user.avatar_url)) {
          try {
            await Common.deleteImageOnCloudinary(user.avatar_url);
          } catch (deleteError) {
            console.log("Không thể xóa avatar cũ:", deleteError.message);
          }
        }

        const uploadResult = await Common.uploadImageToCloudinary(req.file);
        updateData.avatar_url = uploadResult.secure_url;
      } catch (uploadError) {
        console.error("Avatar upload error:", uploadError);
        return res.status(500).json({
          success: false,
          message: "Lỗi khi upload avatar",
          error: 'Internal server error',
        });
      }
    }

    await user.update(updateData);

    const updatedUser = await User.findByPk(user.id, {});

    res.json({
      success: true,
      message: "Cập nhật profile thành công",
      data: {
        id: updatedUser.id,
        full_name: updatedUser.full_name,
        email: updatedUser.email,
        role: updatedUser.role,
        phone: updatedUser.phone,
        gender: updatedUser.gender,
        dob: updatedUser.dob,
        address: updatedUser.address || [],
        bio: updatedUser.bio,
        avatar_url: updatedUser.avatar_url,
        updated_at: updatedUser.updated_at,
      },
    });
  } catch (error) {
    console.error("Update profile error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi cập nhật profile",
      error: 'Internal server error',
    });
  }
};

export const uploadAvatar = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Vui lòng chọn file ảnh để upload",
      });
    }

    const user = await User.findOne({
      where: { id: req.user.id, is_active: true },
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy người dùng",
      });
    }

    try {
      if (user.avatar_url && !Common.isDefaultAvatar(user.avatar_url)) {
        try {
          await Common.deleteImageOnCloudinary(user.avatar_url);
        } catch (deleteError) {
          console.log("Không thể xóa avatar cũ:", deleteError.message);
        }
      }

      const uploadResult = await Common.uploadImageToCloudinary(req.file);

      await user.update({
        avatar_url: uploadResult.secure_url,
        updated_at: new Date(),
      });

      res.json({
        success: true,
        message: "Upload avatar thành công",
        data: {
          id: user.id,
          avatar_url: uploadResult.secure_url,
          upload_info: {
            public_id: uploadResult.public_id,
            width: uploadResult.width,
            height: uploadResult.height,
            format: uploadResult.format,
            bytes: uploadResult.bytes,
          },
        },
      });
    } catch (uploadError) {
      console.error("Avatar upload error:", uploadError);
      return res.status(500).json({
        success: false,
        message: "Lỗi khi upload avatar",
        error: 'Internal server error',
      });
    }
  } catch (error) {
    console.error("Upload avatar error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi upload avatar",
      error: 'Internal server error',
    });
  }
};

const normalizePhoneNumber = (phone) => {
  if (!phone) return [];
  let normalized = phone.replace(/[\s\-()]/g, '');
  let result = [];
  if (normalized.startsWith('+84')) {
    result.push(normalized);
    result.push('0' + normalized.substring(3));
  } else if (normalized.startsWith('84')) {
    result.push('+' + normalized);
    result.push('0' + normalized.substring(2));
  } else if (normalized.startsWith('0')) {
    result.push(normalized);
    result.push('+84' + normalized.substring(1));
  } else {
    result.push(normalized);
  }
  return result;
};

export const findUserByEmailorPhone = async (req, res) => {
  try {
    const { keyword } = req.query;
    console.log("sssssssssssssssssssss:", keyword);

    const currentUserId = req.user?.id;
    if (!keyword) {
      return res.status(400).json({
        success: false,
        message: "Vui lòng cung cấp trường tìm kiếm (email hoặc số điện thoại).",
      });
    }
    const normalizedKeywords = normalizePhoneNumber(keyword);
    console.log("Normalized Keyword:", normalizedKeywords);
    let orPhone = normalizedKeywords.map(nk => ({ phone: { [Op.like]: `%${nk}%` } }));
    let whereClause = {
      is_active: true,
      id: { [Op.ne]: currentUserId },
      [Op.or]: [
        { email: keyword },
        ...orPhone,
      ],
    };
    if (req.user?.register_by === "email") {
      whereClause.is_verify_email = true;
    }
    const users = await User.findAll({
      where: whereClause,
      attributes: ["id", "full_name", "email", "phone"],
    });
    const foundUser = users.find(u => {
      if (u.phone) {
        const normalizedDbPhones = normalizePhoneNumber(u.phone);
        return normalizedDbPhones.some(dbPhone => normalizedKeywords.includes(dbPhone));
      }
      return false;
    }) || users.find(u => u.email === keyword);
    if (!foundUser) {
      return res.status(404).json({ success: false, message: "Không tìm thấy người dùng." });
    }
    res.json({ success: true, data: foundUser });
  } catch (error) {
    console.error("Find user by search error:", error);
    res.status(500).json({ success: false, message: "Lỗi server khi tìm kiếm người dùng." });
  }
};

export const getUsers = async (req, res) => {
  try {
    const { search, role, rank_id } = req.query;
    const { page, limit, offset } = parsePagination(req.query);

    const whereClause = {};

    if (search) {
      whereClause[Op.or] = [
        { full_name: { [Op.like]: `%${search}%` } },
        { email: { [Op.like]: `%${search}%` } },
        { phone: { [Op.like]: `%${search}%` } },
      ];
    }

    if (role) {
      whereClause.role = role;
    }
    if (rank_id) {
      const rankId = parsePositiveInt(rank_id);
      if (!rankId) {
        return res.status(400).json({ success: false, message: "rank_id không hợp lệ" });
      }
      whereClause.rank_id = rankId;
    }
    whereClause.email = { [Op.ne]: 'admin@samngoclinh.com' };
    const { count, rows } = await User.findAndCountAll({
      where: whereClause,

      limit,
      offset,
      order: [["created_at", "DESC"]],
    });

    res.json({
      success: true,
      data: {
        users: rows,
        pagination: {
          currentPage: page,
          totalPages: Math.ceil(count / limit),
          totalItems: count,
          itemsPerPage: limit,
        },
      },
    });
  } catch (error) {
    console.error("Get users error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi lấy danh sách người dùng",
    });
  }
};

export const getUserDetail = async (req, res) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: "ID người dùng không hợp lệ" });
    }

    const transactionPagination = parsePaginationByKeys(req.query, "transaction_page", "transaction_limit");
    const orderPagination = parsePaginationByKeys(req.query, "order_page", "order_limit");
    const productServicePagination = parsePaginationByKeys(req.query, "product_service_page", "product_service_limit");
    const commissionLogPagination = parsePaginationByKeys(req.query, "commission_log_page", "commission_log_limit");
    const productTransferPagination = parsePaginationByKeys(req.query, "product_transfer_page", "product_transfer_limit");
    const productPagination = parsePaginationByKeys(req.query, "product_page", "product_limit");

    const user = await User.findOne({
      where: { id: id },
      include: [
        { model: Rank, as: "rank" },
        { model: Wallet, as: "wallet" },
        { model: UserSales },
        {
          model: ProductService,
          limit: productServicePagination.limit,
          offset: productServicePagination.offset,
          order: [["created_at", "DESC"]],
        },
        {
          model: Order,
          limit: orderPagination.limit,
          offset: orderPagination.offset,
          order: [["created_at", "DESC"]],
        },
        {
          model: Transaction,
          limit: transactionPagination.limit,
          offset: transactionPagination.offset,
          order: [["created_at", "DESC"]],
        },
        { model: Banking },
        { model: Document },
      ],
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy người dùng",
      });
    }

    const [
      transactionCount,
      orderCount,
      productServiceCount,
      commissionLogCount,
      productTransferCount,
      productCount,
    ] = await Promise.all([
      Transaction.count({ where: { user_id: id } }),
      Order.count({ where: { user_id: id } }),
      ProductService.count({ where: { user_id: id } }),
      CommissionLog.count({
        where: { [Op.or]: [{ from_user_id: id }, { to_user_id: id }] },
      }),
      ProductTransfer.count({
        where: { [Op.or]: [{ from_user_id: id }, { to_user_id: id }] },
      }),
      Product.count({ where: { user_id: id } }),
    ]);
    const [commissionLogs, productTransfers, plants] = await Promise.all([
      CommissionLog.findAll({
        where: { [Op.or]: [{ from_user_id: id }, { to_user_id: id }] },
        limit: commissionLogPagination.limit,
        offset: commissionLogPagination.offset,
        order: [["created_at", "DESC"]],
      }),
      ProductTransfer.findAll({
        where: { [Op.or]: [{ from_user_id: id }, { to_user_id: id }] },
        limit: productTransferPagination.limit,
        offset: productTransferPagination.offset,
        order: [["transferred_at", "DESC"]],
      }),
      Product.findAll({
        where: { user_id: id },
        limit: productPagination.limit,
        offset: productPagination.offset,
        order: [["id", "DESC"]],
      })
    ]);

    user.CommissionLogs = commissionLogs;
    user.ProductTransfers = productTransfers;
    user.Plants = plants;

    const userData = user.toJSON();
    userData.CommissionLogs = commissionLogs;
    userData.ProductTransfers = productTransfers;
    userData.Plants = plants;

    res.json({
      success: true,
      data: {
        user: userData,
        pagination: {
          transactions: {
            currentPage: transactionPagination.page,
            totalPages: Math.ceil(transactionCount / transactionPagination.limit),
            totalItems: transactionCount,
            itemsPerPage: transactionPagination.limit,
          },
          orders: {
            currentPage: orderPagination.page,
            totalPages: Math.ceil(orderCount / orderPagination.limit),
            totalItems: orderCount,
            itemsPerPage: orderPagination.limit,
          },
          product_services: {
            currentPage: productServicePagination.page,
            totalPages: Math.ceil(productServiceCount / productServicePagination.limit),
            totalItems: productServiceCount,
            itemsPerPage: productServicePagination.limit,
          },
          commission_logs: {
            currentPage: commissionLogPagination.page,
            totalPages: Math.ceil(commissionLogCount / commissionLogPagination.limit),
            totalItems: commissionLogCount,
            itemsPerPage: commissionLogPagination.limit,
          },
          product_transfers: {
            currentPage: productTransferPagination.page,
            totalPages: Math.ceil(productTransferCount / productTransferPagination.limit),
            totalItems: productTransferCount,
            itemsPerPage: productTransferPagination.limit,
          },
          products: {
            currentPage: productPagination.page,
            totalPages: Math.ceil(productCount / productPagination.limit),
            totalItems: productCount,
            itemsPerPage: productPagination.limit,
          },
        },
      },
    });
  } catch (error) {
    console.error("Get user detail error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi lấy chi tiết người dùng",
    });
  }
};

export const createUser = async (req, res) => {
  try {
    const {
      full_name,
      email,
      password,
      role,
      phone,
      gender,
      dob,
      address,
      bio,
      permissions,
    } = req.body;

    if (!full_name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "Vui lòng điền đầy đủ thông tin",
      });
    }

    const existingUser = await User.findOne({ where: { email } });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: "Email đã được sử dụng",
      });
    }

    if (phone) {
      const existingPhone = await User.findOne({ where: { phone } });
      if (existingPhone) {
        return res.status(400).json({
          success: false,
          message: "Số điện thoại đã được sử dụng",
        });
      }
    }
    const rank = await Rank.findOne({ where: { level: 1 } });
    if (!rank) {
      return res.status(500).json({
        success: false,
        message: "Không tìm thấy cấp bậc mặc định.",
      });
    }

    const isRealAdmin = req.user?.role === 'admin';
    if ((role !== undefined || permissions !== undefined) && !isRealAdmin) {
      console.warn(`🚫 Privilege-set blocked on createUser: user #${req.user?.id} (role=${req.user?.role}) tried role/permissions`);
    }
    const body = {
      full_name,
      email,
      password,
      role: isRealAdmin ? role : "user",
      phone: phone || null,
      gender,
      dob: normalizeDob(dob),
      address,
      bio,
      referral_code: await Common.generateUniqueReferralCode(User),
      rank_id: rank.id,
      is_verify_email: true,
      is_approve_by_admin: true,
      register_by: "email",
      permissions: isRealAdmin ? (permissions || null) : null,
    };

    const user = await User.create(body);

    try {
      await Wallet.create({
        user_id: user.id,
        balance: 0,
        currency: "VND",
        is_active: true,
      });
      console.log("Wallet created successfully for user:", user.id);
    } catch (walletError) {
      console.error("Failed to create wallet for user:", user.id, walletError);
    }

    res.status(201).json({
      success: true,
      message: "Tạo người dùng thành công",
      data: {
        user: {
          id: user.id,
          full_name: user.full_name,
          email: user.email,
          role: user.role,
          phone: user.phone,
          gender: user.gender,
          dob: user.dob,
          address: user.address,
          referral_code: user.referral_code,
          rank_id: user.rank_id,
          created_at: user.created_at,
        },
      },
    });
  } catch (error) {
    console.error("Create user error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi tạo người dùng",
    });
  }
};

export const updateUser = async (req, res) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: "ID người dùng không hợp lệ" });
    }
    const {
      full_name,
      email,
      role,
      password,
      phone,
      gender,
      dob,
      address,
      bio,
      avatar_url,
      is_active,
      rank_id,
      is_approve_by_admin,
      permissions,
    } = req.body;

    const user = await User.findOne({
      where: { id },
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy người dùng",
      });
    }

    if (email && email !== user.email) {
      const existingUser = await User.findOne({
        where: {
          email,
          id: { [Op.ne]: id },
        },
      });
      if (existingUser) {
        return res.status(400).json({
          success: false,
          message: "Email đã được sử dụng",
        });
      }
    }

    if (phone && phone !== user.phone) {
      const existingPhone = await User.findOne({
        where: {
          phone,
          id: { [Op.ne]: id },
        },
      });
      if (existingPhone) {
        return res.status(400).json({
          success: false,
          message: "Số điện thoại đã được sử dụng",
        });
      }
    }

    const isRealAdmin = req.user?.role === 'admin';
    if ((role !== undefined || permissions !== undefined) && !isRealAdmin) {
      console.warn(`🚫 Privilege-change blocked: user #${req.user?.id} (role=${req.user?.role}) tried to set role/permissions on user #${id}`);
    }

    const updateData = { updated_at: new Date() };
    if (full_name) updateData.full_name = full_name;
    if (email) updateData.email = email;
    if (role && isRealAdmin) updateData.role = role;
    if (password) updateData.password = password;
    if (phone) updateData.phone = phone;
    if (gender) updateData.gender = gender;
    if (dob) updateData.dob = dob;
    if (address) updateData.address = address;
    if (bio) updateData.bio = bio;
    if (avatar_url) updateData.avatar_url = avatar_url;
    if (typeof is_active === "boolean") updateData.is_active = is_active;
    if (rank_id) {
      const rankId = parsePositiveInt(rank_id);
      if (!rankId) {
        return res.status(400).json({ success: false, message: "rank_id không hợp lệ" });
      }
      updateData.rank_id = rankId;
    }
    if (typeof is_approve_by_admin === "boolean")
      updateData.is_approve_by_admin = is_approve_by_admin;
    if (permissions !== undefined && isRealAdmin) {
      updateData.permissions = permissions;
    }

    await user.update(updateData);

    res.json({
      success: true,
      message: "Cập nhật người dùng thành công",
      data: {
        id: user.id,
        full_name: user.full_name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        gender: user.gender,
        dob: user.dob,
        address: user.address,
        bio: user.bio,
        avatar_url: user.avatar_url,
        is_active: user.is_active,
        rank_id: user.rank_id,
        updated_at: user.updated_at,
        is_approve_by_admin: user.is_approve_by_admin,
      },
    });
  } catch (error) {
    console.error("Update user error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi cập nhật người dùng",
    });
  }
};

export const deleteUser = async (req, res) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: "ID người dùng không hợp lệ" });
    }

    if (id === req.user.id) {
      return res.status(400).json({
        success: false,
        message: "Không thể xóa tài khoản của chính mình",
      });
    }
    const user = await User.findOne({
      where: { id, is_deleted: false },
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy người dùng",
      });
    }

    await user.update({
      is_deleted: true,
      deleted_at: new Date(),
      deleted_by: req.user.id,
      updated_at: new Date(),
    });

    res.json({
      success: true,
      message: "Xóa người dùng thành công",
    });
  } catch (error) {
    console.error("Delete user error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi xóa người dùng",
    });
  }
};

export const restoreUser = async (req, res) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: "ID người dùng không hợp lệ" });
    }

    const user = await User.findOne({ where: { id, is_deleted: true } });
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy người dùng",
      });
    }

    await user.update({
      is_deleted: false,
      deleted_at: null,
      deleted_by: null,
      updated_at: new Date(),
    });

    const existingWallet = await Wallet.findOne({
      where: { user_id: user.id },
    });
    if (!existingWallet) {
      try {
        await Wallet.create({
          user_id: user.id,
          balance: 0,
          currency: "VND",
          is_active: true,
        });
        console.log("Wallet created successfully for restored user:", user.id);
      } catch (walletError) {
        console.error(
          "Failed to create wallet for restored user:",
          user.id,
          walletError
        );
      }
    }

    res.json({
      success: true,
      message: "Khôi phục người dùng thành công",
      data: {
        id: user.id,
        full_name: user.full_name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        is_active: user.is_active,
        updated_at: user.updated_at,
      },
    });
  } catch (error) {
    console.error("Restore user error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi khôi phục người dùng",
    });
  }
};

export const getUsersByDeleted = async (req, res) => {
  try {
    const { search, role } = req.query;
    const { page, limit, offset } = parsePagination(req.query);

    const whereClause = { is_deleted: true };

    if (search) {
      whereClause[Op.or] = [
        { full_name: { [Op.like]: `%${search}%` } },
        { email: { [Op.like]: `%${search}%` } },
        { phone: { [Op.like]: `%${search}%` } },
      ];
    }

    if (role) {
      whereClause.role = role;
    }

    const { count, rows } = await User.findAndCountAll({
      where: whereClause,
      attributes: [
        "id",
        "full_name",
        "email",
        "role",
        "phone",
        "gender",
        "dob",
        "address",
        "avatar_url",
        "referral_code",
        "rank_id",
        "created_at",
        "updated_at",
      ],
      limit,
      offset,
      order: [["created_at", "DESC"]],
    });

    res.json({
      success: true,
      data: {
        users: rows,
        pagination: {
          currentPage: page,
          totalPages: Math.ceil(count / limit),
          totalItems: count,
          itemsPerPage: limit,
        },
      },
    });
  } catch (error) {
    console.error("Get deleted users error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi lấy danh sách người dùng đã xóa",
    });
  }
};

export const getUsersByDeletedCount = async (req, res) => {
  try {
    const whereClause = { is_deleted: true };
    const count = await User.count({
      where: whereClause,
    });

    res.json({
      success: true,
      data: { count },
    });
  } catch (error) {
    console.error("Get deleted users count error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi lấy số lượng người dùng đã xóa",
    });
  }
};

export const generateReferralQR = async (req, res) => {
  try {
    const user = await User.findByPk(req.user.id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy người dùng",
      });
    }

    let referralCode = user.referral_code;
    if (!referralCode) {
      referralCode = await Common.generateUniqueReferralCode(User);
      await user.update({ referral_code: referralCode });
    }

    const referralUrl = new URL("/register", Common.getFrontendBaseUrl(req));
    referralUrl.searchParams.set("ref", referralCode);
    const referralLink = referralUrl.toString();

    let qrCodeBase64 = null;
    try {
      qrCodeBase64 = await QRCode.toDataURL(referralLink, {
        width: 300,
        margin: 2,
        color: { dark: "#10B981", light: "#FFFFFF" },
      });
    } catch (qrErr) {
      console.error("QR code generation error:", qrErr);
      return res.status(500).json({
        success: false,
        message: "Lỗi khi tạo mã QR.",
      });
    }

    res.json({
      success: true,
      data: {
        referral_code: referralCode,
        referral_link: referralLink,
        qr_code_base64: qrCodeBase64,
        user_name: user.full_name,
        message: "Chia sẻ mã QR này để mời bạn bè đăng ký!",
      },
    });
  } catch (error) {
    console.error("Generate referral QR error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi tạo mã QR giới thiệu",
    });
  }
};
export const deleteOwnAccount = async (req, res) => {
  try {
    const userId = req.user.id;
    const user = await User.findOne({ where: { id: userId, is_deleted: false } });
    if (!user) {
      return res
        .status(404)
        .json({ success: false, message: "Không tìm thấy tài khoản" });
    }

    await user.update({
      is_deleted: true,
      deleted_by: userId,
      deleted_at: new Date(),
    });
    return res.json({
      success: true,
      message:
        "Đã xóa tài khoản thành công. Thông tin cá nhân đã được bảo mật.",
    });
  } catch (error) {
    console.error("Delete own account error:", error);
    return res
      .status(500)
      .json({ success: false, message: "Lỗi server khi xóa tài khoản" });
  }
};

export const logout = async (req, res) => {
  try {
    const userId = req.user.id;

    const user = await User.findByPk(userId);
    if (!user) {
      return res
        .status(404)
        .json({ success: false, message: "Không tìm thấy tài khoản" });
    }

    await user.update({
      fcm_token: null,
    });

    return res.json({ success: true, message: "Đăng xuất thành công" });
  } catch (error) {
    console.error("Logout error:", error);
    return res
      .status(500)
      .json({ success: false, message: "Lỗi server khi đăng xuất" });
  }
};

export const updateLanguage = async (req, res) => {
  try {
    const { language } = req.body;
    if (language !== "en" && language !== "vi") {
      return res
        .status(400)
        .json({ success: false, message: "Ngôn ngữ không hợp lệ" });
    }
    await User.update({ language }, { where: { id: req.user.id } });
    return res.json({ success: true, data: { language } });
  } catch (error) {
    console.error("Update language error:", error);
    return res
      .status(500)
      .json({ success: false, message: "Lỗi server khi cập nhật ngôn ngữ" });
  }
};

const phoneLookupVariants = (rawPhone) => {
  if (!rawPhone) return [];
  const phone = String(rawPhone).replace(/\s+/g, '');
  const variants = new Set([phone]);
  let national = null;
  if (phone.startsWith('+84')) national = phone.slice(3);
  else if (phone.startsWith('84') && phone.length >= 11) national = phone.slice(2);
  else if (phone.startsWith('0')) national = phone.slice(1);
  if (national) {
    variants.add('+84' + national);
    variants.add('84' + national);
    variants.add('0' + national);
  }
  return [...variants];
};

export const sendLoginOtp = async (req, res) => {
  try {
    const rawPhone = req.body.phone;
    if (!rawPhone) {
      return res.status(400).json({ success: false, message: "Vui lòng cung cấp số điện thoại" });
    }
    const phone = FirebaseSMSService.formatPhoneNumberToE164(rawPhone);
    const pv = FirebaseSMSService.validatePhoneNumber(phone);
    if (!pv.valid) {
      return res.status(400).json({ success: false, message: pv.message });
    }
    const code = await createPhoneOtp(phone);
    const sent = await ZaloZnsService.sendOtp(phone, code);
    const devReturn = process.env.NODE_ENV !== "production" && (sent.notConfigured || process.env.OTP_DEV_RETURN === "true");
    if (!sent.success && !devReturn) {
      if (sent.code === 'INVALID_REFRESH_TOKEN') {
        console.error('[Zalo OTP] Invalid refresh token. Please update settings.zalo_config.oa_refresh_token with the latest OA refresh_token.');
        return res.status(502).json({
          success: false,
          message: "Zalo OTP chưa sẵn sàng, vui lòng thử lại sau hoặc đăng nhập bằng phương thức khác",
        });
      }
      return res.status(502).json({ success: false, message: sent.message || "Không gửi được OTP qua Zalo" });
    }
    return res.status(200).json({
      success: true,
      message: "Đã gửi mã OTP",
      ...(devReturn ? { dev_otp: code } : {}),
    });
  } catch (e) {
    console.error("sendLoginOtp error:", e);
    return res.status(500).json({ success: false, message: "Lỗi máy chủ khi gửi OTP" });
  }
};

export const registerWithPhone = async (req, res) => {
  try {
    const {
      firebase_token,
      phone: rawPhone,
      otp,
      full_name,
      referral_code,
      gender,
      dob,
      address,
      bio,
    } = req.body;
    const { referralUser: existingReferral } = await resolveReferralUser(referral_code, 'register-phone');

    if (!full_name) {
      return res.status(400).json({ success: false, message: "Vui lòng cung cấp họ tên" });
    }
    let phone;
    if (otp) {
      if (!rawPhone) {
        return res.status(400).json({ success: false, message: "Vui lòng cung cấp số điện thoại và mã OTP" });
      }
      phone = FirebaseSMSService.formatPhoneNumberToE164(rawPhone);
      const otpResult = await verifyPhoneOtp(phone, otp);
      if (!otpResult.success) {
        return res.status(401).json({ success: false, message: otpResult.message });
      }
    } else if (firebase_token) {
      const verifyResult = await FirebaseSMSService.verifyIdToken(firebase_token);
      if (!verifyResult.success) {
        return res.status(401).json({ success: false, message: "Token Firebase không hợp lệ hoặc đã hết hạn" });
      }
      phone = verifyResult.phone;
    } else {
      return res.status(400).json({ success: false, message: "Vui lòng cung cấp mã OTP hoặc token" });
    }

    const existingUser = await User.findOne({ where: { phone: { [Op.in]: phoneLookupVariants(phone) } } });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: "Số điện thoại đã được đăng ký",
        data: { phone },
      });
    }

    let newReferralCode;
    try {
      newReferralCode = await Common.generateUniqueReferralCode(User);
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: 'Internal server error',
      });
    }

    const rank = await Rank.findOne({ where: { level: 1 } });
    if (!rank) {
      return res.status(500).json({
        success: false,
        message: "Không tìm thấy cấp bậc mặc định",
      });
    }

    let addressData = [];
    if (address) {
      addressData = parseAddressInput(address);
      if (!addressData) {
        return res.status(400).json({
          success: false,
          message: "address không đúng định dạng JSON array",
        });
      }
    }

    const userData = {
      full_name,
      phone,
      gender,
      dob,
      address: addressData,
      bio,
      role: "user",
      is_verify_email: true,
      is_approve_by_admin: true,
      is_active: true,
      referral_code: newReferralCode,
      referred_by: existingReferral ? existingReferral.id : null,
      rank_id: rank.id,
      register_by: "phone",
    };

    let user;
    await sequelize.transaction(async (t) => {
      user = await User.create(userData, { transaction: t });
      if (existingReferral) {
        await ReferralService.createReferral(existingReferral.id, user.id, t);
        await ReferralService.grantSignupTimeReward(existingReferral.id, user.id, t);
      }
      await Wallet.create({
        user_id: user.id,
        balance: 0,
        currency: "VND",
        is_active: true,
      }, { transaction: t });
    });
    if (existingReferral) {
      ReferralService.notifySignupTimeReward(existingReferral.id, user.id)
        .catch((error) => console.error('Referral reward notification failed:', error));
    }
    console.log("Phone user + referral reward + wallet created atomically for user:", user.id);

    const token = jwt.sign(
      {
        id: user.id,
        phone: user.phone,
        email: user.email,
        role: user.role,
      },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || "365d" }
    );

    res.status(201).json({
      success: true,
      message:
        "Đăng ký thành công với số điện thoại, vui lòng đợi admin duyệt tài khoản",
      data: {
        token,
        user: {
          id: user.id,
          full_name: user.full_name,
          phone: user.phone,
          role: user.role,
          gender: user.gender,
          dob: user.dob,
          address: user.address || [],
          referral_code: user.referral_code,
          is_verify_email: user.is_verify_email,
          rank_id: user.rank_id,
          created_at: user.created_at,
        },
      },
    });
  } catch (error) {
    console.error("Register with phone error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi đăng ký bằng số điện thoại",
    });
  }
};

export const loginWithPhone = async (req, res) => {
  try {
    const { firebase_token, phone: rawPhone, otp } = req.body;

    let phone;
    if (otp) {
      if (!rawPhone) {
        return res.status(400).json({ success: false, message: "Vui lòng cung cấp số điện thoại và mã OTP" });
      }
      phone = FirebaseSMSService.formatPhoneNumberToE164(rawPhone);
      const otpResult = await verifyPhoneOtp(phone, otp);
      if (!otpResult.success) {
        return res.status(401).json({ success: false, message: otpResult.message });
      }
    } else if (firebase_token) {
      const verifyResult = await FirebaseSMSService.verifyIdToken(firebase_token);
      if (!verifyResult.success) {
        return res.status(401).json({ success: false, message: "Token Firebase không hợp lệ hoặc đã hết hạn" });
      }
      phone = verifyResult.phone;
    } else {
      return res.status(400).json({ success: false, message: "Vui lòng cung cấp mã OTP hoặc token" });
    }

    const user = await User.findOne({ where: { phone: { [Op.in]: phoneLookupVariants(phone) } } });
    if (!user) {
      return res.status(404).json({
        success: false,
        message:
          "Số điện thoại chưa được đăng ký. Vui lòng đăng ký tài khoản mới.",
      });
    }

    if (!user.is_active) {
      return res.status(403).json({
        success: false,
        message:
          "Tài khoản của bạn đã bị khóa. Vui lòng liên hệ quản trị viên.",
      });
    }

    if (user.is_approve_by_admin === false) {
      return res.status(403).json({
        success: false,
        message: "Tài khoản của bạn đang chờ được phê duyệt bởi quản trị viên.",
      });
    }

    if (user.is_deleted) {
      return res.status(403).json({
        success: false,
        message:
          "Tài khoản của bạn đã bị xóa. Vui lòng liên hệ quản trị viên.",
      });
    }

    const token = jwt.sign(
      {
        id: user.id,
        phone: user.phone,
        email: user.email,
        role: user.role,
      },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || "365d" }
    );

    logAudit('auth.login', user.id, `user:${user.id}`, { method: 'phone', ip: clientIp(req) });

    const rank = user.rank_id ? await Rank.findByPk(user.rank_id) : null;

    res.json({
      success: true,
      message: "Đăng nhập thành công",
      data: {
        token,
        user: {
          id: user.id,
          full_name: user.full_name,
          email: user.email,
          phone: user.phone,
          avatar_url: user.avatar_url,
          gender: user.gender,
          dob: user.dob,
          address: user.address || [],
          bio: user.bio,
          role: user.role,
          referral_code: user.referral_code,
          is_verify_email: user.is_verify_email,
          rank_id: user.rank_id,
          rank: rank
            ? {
              id: rank.id,
              name: rank.name,
              level: rank.level,
            }
            : null,
          created_at: user.created_at,
        },
      },
    });
  } catch (error) {
    console.error("Login with phone error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi đăng nhập bằng số điện thoại",
    });
  }
};

export const loginWithPhonePassword = async (req, res) => {
  try {
    const { phone: rawPhone, password } = req.body;

    if (!rawPhone || !password) {
      return res.status(400).json({
        success: false,
        message: "Vui lòng nhập số điện thoại và mật khẩu",
      });
    }

    const phone = FirebaseSMSService.formatPhoneNumberToE164(rawPhone);

    const user = await User.scope("withPassword").findOne({
      where: { phone: { [Op.in]: phoneLookupVariants(phone) } },
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message:
          "Số điện thoại chưa được đăng ký. Vui lòng đăng ký tài khoản mới.",
      });
    }

    if (!user.password) {
      return res.status(401).json({
        success: false,
        code: "PASSWORD_NOT_SET",
        message:
          "Tài khoản chưa thiết lập mật khẩu. Vui lòng đăng nhập bằng OTP rồi thiết lập mật khẩu trong phần tài khoản.",
      });
    }

    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) {
      return res.status(401).json({
        success: false,
        message: "Số điện thoại hoặc mật khẩu không đúng",
      });
    }

    if (!user.is_active) {
      return res.status(403).json({
        success: false,
        message:
          "Tài khoản của bạn đã bị khóa. Vui lòng liên hệ quản trị viên.",
      });
    }

    if (user.is_approve_by_admin === false) {
      return res.status(403).json({
        success: false,
        message: "Tài khoản của bạn đang chờ được phê duyệt bởi quản trị viên.",
      });
    }

    if (user.is_deleted) {
      return res.status(403).json({
        success: false,
        message:
          "Tài khoản của bạn đã bị xóa. Vui lòng liên hệ quản trị viên.",
      });
    }

    const token = jwt.sign(
      {
        id: user.id,
        phone: user.phone,
        email: user.email,
        role: user.role,
      },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || "365d" }
    );

    logAudit('auth.login', user.id, `user:${user.id}`, { method: 'phone_password', ip: clientIp(req) });

    const rank = user.rank_id ? await Rank.findByPk(user.rank_id) : null;

    res.json({
      success: true,
      message: "Đăng nhập thành công",
      data: {
        token,
        user: {
          id: user.id,
          full_name: user.full_name,
          email: user.email,
          phone: user.phone,
          avatar_url: user.avatar_url,
          gender: user.gender,
          dob: user.dob,
          address: user.address || [],
          bio: user.bio,
          role: user.role,
          referral_code: user.referral_code,
          is_verify_email: user.is_verify_email,
          rank_id: user.rank_id,
          rank: rank
            ? {
              id: rank.id,
              name: rank.name,
              level: rank.level,
            }
            : null,
          created_at: user.created_at,
        },
      },
    });
  } catch (error) {
    console.error("Login with phone password error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi đăng nhập bằng số điện thoại và mật khẩu",
    });
  }
};

export const loginWithSocial = async (req, res) => {
  try {
    const { firebase_token, provider, referral_code } = req.body;
    const { referralUser: existingReferral } = await resolveReferralUser(referral_code, 'login-social');

    if (!firebase_token || !provider) {
      return res.status(400).json({
        success: false,
        message: "Vui lòng cung cấp token Firebase và nhà cung cấp đăng nhập",
      });
    }

    const expectedProviders = {
      google: "google.com",
      apple: "apple.com",
    };
    const expectedProvider = expectedProviders[provider];
    if (!expectedProvider) {
      return res.status(400).json({
        success: false,
        message: "Nhà cung cấp đăng nhập không được hỗ trợ",
      });
    }

    const verifyResult = await FirebaseSMSService.verifyIdToken(firebase_token);
    if (!verifyResult.success) {
      return res.status(401).json({
        success: false,
        message: "Token Firebase không hợp lệ hoặc đã hết hạn",
      });
    }

    const decodedToken = verifyResult.decodedToken || {};
    const firebaseProvider = decodedToken.firebase?.sign_in_provider;
    if (firebaseProvider && firebaseProvider !== expectedProvider) {
      return res.status(400).json({
        success: false,
        message: "Token Firebase không khớp nhà cung cấp đăng nhập",
      });
    }

    const email = decodedToken.email;
    if (!email) {
      return res.status(400).json({
        success: false,
        message: "Tài khoản đăng nhập xã hội không cung cấp email",
      });
    }

    let user = await User.findOne({ where: { email } });

    if (!user) {
      const referralCode = await Common.generateUniqueReferralCode(User);
      const rank = await Rank.findOne({ where: { level: 1 } });
      if (!rank) {
        return res.status(500).json({
          success: false,
          message: "Không tìm thấy cấp bậc mặc định.",
        });
      }

      await sequelize.transaction(async (t) => {
        user = await User.create({
          full_name:
            decodedToken.name ||
            req.body.full_name ||
            email.split("@")[0],
          email,
          avatar_url: decodedToken.picture || null,
          role: "user",
          is_verify_email: true,
          is_approve_by_admin: true,
          is_active: true,
          referral_code: referralCode,
          referred_by: existingReferral ? existingReferral.id : null,
          rank_id: rank.id,
          register_by: "email",
        }, { transaction: t });

        if (existingReferral) {
          await ReferralService.createReferral(existingReferral.id, user.id, t);
          await ReferralService.grantSignupTimeReward(existingReferral.id, user.id, t);
        }
        await Wallet.create({
          user_id: user.id,
          balance: 0,
          type: "user",
        }, { transaction: t });
      });
      if (existingReferral) {
        ReferralService.notifySignupTimeReward(existingReferral.id, user.id)
          .catch((error) => console.error('Referral reward notification failed:', error));
      }
    }

    if (!user.is_active) {
      return res.status(403).json({
        success: false,
        message:
          "Tài khoản của bạn đã bị khóa. Vui lòng liên hệ quản trị viên.",
      });
    }

    if (user.is_deleted) {
      return res.status(403).json({
        success: false,
        message:
          "Tài khoản của bạn đã bị xóa. Vui lòng liên hệ quản trị viên.",
      });
    }

    if (user.is_approve_by_admin === false) {
      return res.status(403).json({
        success: false,
        message: "Tài khoản của bạn đang chờ được phê duyệt bởi quản trị viên.",
      });
    }

    const updates = {};
    if (!user.avatar_url && decodedToken.picture) updates.avatar_url = decodedToken.picture;
    if (!user.full_name && decodedToken.name) updates.full_name = decodedToken.name;
    if (!user.is_verify_email) updates.is_verify_email = true;
    if (Object.keys(updates).length) {
      updates.updated_at = new Date();
      await user.update(updates);
    }

    const token = jwt.sign(
      {
        id: user.id,
        email: user.email,
        role: user.role,
      },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || "365d" }
    );

    logAudit('auth.login', user.id, `user:${user.id}`, { method: 'social', ip: clientIp(req) });

    const rank = user.rank_id ? await Rank.findByPk(user.rank_id) : null;

    res.json({
      success: true,
      message: "Đăng nhập thành công",
      data: {
        token,
        user: {
          id: user.id,
          full_name: user.full_name,
          email: user.email,
          phone: user.phone,
          avatar_url: user.avatar_url,
          gender: user.gender,
          dob: user.dob,
          address: user.address || [],
          bio: user.bio,
          role: user.role,
          referral_code: user.referral_code,
          is_verify_email: user.is_verify_email,
          rank_id: user.rank_id,
          rank: rank
            ? {
                id: rank.id,
                name: rank.name,
                level: rank.level,
              }
            : null,
          created_at: user.created_at,
        },
      },
    });
  } catch (error) {
    console.error("Login with social error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi đăng nhập mạng xã hội",
    });
  }
};

export const deactivateUser = async (req, res) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: "ID người dùng không hợp lệ" });
    }

    if (id === req.user.id) {
      return res.status(400).json({
        success: false,
        message: "Không thể deactivate tài khoản của chính mình",
      });
    }

    const user = await User.findOne({
      where: { id },
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy người dùng",
      });
    }

    if (!user.is_active) {
      return res.status(400).json({
        success: false,
        message: "Người dùng này đã bị deactivate",
      });
    }

    await user.update({
      is_active: false,
      updated_at: new Date(),
    });

    console.log(`✅ [Deactivate User] User ID: ${id}, Admin ID: ${req.user.id}`);

    res.status(200).json({
      success: true,
      message: "Deactivate người dùng thành công. Người dùng sẽ không thể đăng nhập.",
      data: {
        id: user.id,
        full_name: user.full_name,
        email: user.email,
        phone: user.phone,
        is_active: false,
        deactivated_at: new Date(),
      },
    });
  } catch (error) {
    console.error("Deactivate user error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi deactivate người dùng",
    });
  }
};

export const reactivateUser = async (req, res) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: "ID người dùng không hợp lệ" });
    }

    const user = await User.findOne({
      where: { id },
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy người dùng",
      });
    }

    if (user.is_active) {
      return res.status(400).json({
        success: false,
        message: "Người dùng này đã đang hoạt động",
      });
    }

    await user.update({
      is_active: true,
      updated_at: new Date(),
    });

    console.log(`✅ [Reactivate User] User ID: ${id}, Admin ID: ${req.user.id}`);

    res.status(200).json({
      success: true,
      message: "Kích hoạt lại người dùng thành công",
      data: {
        id: user.id,
        full_name: user.full_name,
        email: user.email,
        phone: user.phone,
        is_active: true,
        reactivated_at: new Date(),
      },
    });
  } catch (error) {
    console.error("Reactivate user error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi kích hoạt lại người dùng",
    });
  }
};

export const getPermissionDefaults = async (req, res) => {
  try {
    res.json({
      success: true,
      data: {
        permissionKeys: PERMISSION_KEYS,
        permissionGroups: PERMISSION_GROUPS,
        defaultPermissions: DEFAULT_PERMISSIONS,
      },
    });
  } catch (error) {
    console.error("Get permission defaults error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi lấy cấu hình quyền",
    });
  }
};
