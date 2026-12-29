import { OTP } from '../models/index.js';
import { Op } from 'sequelize';
import { randomInt } from 'crypto';

const OTP_TTL_MIN = 5;

const genCode = () => String(randomInt(100000, 1000000));

export const createPhoneOtp = async (phone) => {
  await OTP.update({ used: true }, { where: { phone, used: false } });
  const code = genCode();
  await OTP.create({ phone, code, expires_at: new Date(Date.now() + OTP_TTL_MIN * 60000), used: false });
  return code;
};

export const verifyPhoneOtp = async (phone, code) => {
  if (!phone || !code) return { success: false, message: 'Thiếu số điện thoại hoặc mã OTP' };
  const rec = await OTP.findOne({
    where: { phone, code: String(code).trim(), used: false, expires_at: { [Op.gt]: new Date() } },
    order: [['id', 'DESC']],
  });
  if (!rec) return { success: false, message: 'Mã OTP không đúng hoặc đã hết hạn' };
  await rec.update({ used: true });
  return { success: true };
};
