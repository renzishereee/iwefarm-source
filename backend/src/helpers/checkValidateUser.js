import { User } from "../models/index.js";

export const checkValidateUser = async (userId) => {
  const user = await User.findByPk(userId);
  if (!user) {
    throw new Error("User not found");
  }
  if (!user.is_active) {
    throw new Error("Tài khoản đã bị khóa hoặc chưa kích hoạt");
  }
  if (!user.is_verify_email) {
    throw new Error("Email chưa được xác thực");
  }
  if (!user.is_approve_by_admin) {
    throw new Error("Tài khoản chưa được admin duyệt");
  }
  return user;
};
