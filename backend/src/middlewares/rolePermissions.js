import { User } from "../models/index.js";
import { Op } from "sequelize";
import { hasPermission as checkUserPermission, getEffectivePermissions } from "../config/permissions.js";

export const checkPermission = (allowedRoles) => {
  return async (req, res, next) => {
    try {
      if (!allowedRoles.includes(req.user.role)) {
        return res.status(403).json({
          success: false,
          message: "Bạn không có quyền truy cập tài nguyên này",
        });
      }

      next();
    } catch (error) {
      console.error("Permission check error:", error);
      res.status(500).json({
        success: false,
        message: "Lỗi server khi kiểm tra quyền",
      });
    }
  };
};

export const checkUserManagementAccess = () => {
  return async (req, res, next) => {
    try {
      const { id: targetUserId } = req.params;
      const currentUser = req.user;

      if (currentUser.role === 'admin') {
        return next();
      }

      if (currentUser.role === 'manager') {
        if (targetUserId) {
          const targetUser = await User.findByPk(targetUserId);
          if (!targetUser) {
            return res.status(404).json({
              success: false,
              message: "Không tìm thấy người dùng",
            });
          }

          if (targetUser.manageBy !== currentUser.id) {
            return res.status(403).json({
              success: false,
              message: "Bạn không có quyền quản lý người dùng này",
            });
          }
        }
        return next();
      }

      return res.status(403).json({
        success: false,
        message: "Bạn không có quyền quản lý người dùng",
      });

    } catch (error) {
      console.error("User management access check error:", error);
      res.status(500).json({
        success: false,
        message: "Lỗi server khi kiểm tra quyền quản lý",
      });
    }
  };
};

export const checkPerm = (permKey) => {
  return async (req, res, next) => {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          message: "Chưa đăng nhập",
        });
      }

      if (req.user.role === 'admin') {
        return next();
      }

      if (!checkUserPermission(req.user, permKey)) {
        return res.status(403).json({
          success: false,
          message: `Bạn không có quyền: ${permKey}`,
        });
      }

      next();
    } catch (error) {
      console.error("Permission check error:", error);
      res.status(500).json({
        success: false,
        message: "Lỗi server khi kiểm tra quyền",
      });
    }
  };
};

export const getUserPermissions = (user) => {
  return getEffectivePermissions(user);
};
