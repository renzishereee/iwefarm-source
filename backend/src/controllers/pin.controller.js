
import { User } from '../models/User.js';
import { pinHelpers, pinLockout } from '../middlewares/pinVerification.js';
import bcrypt from 'bcrypt';
import emailService from '../services/EmailService.js';
import crypto from 'crypto';
import { createPhoneOtp, verifyPhoneOtp } from '../services/PhoneOtpService.js';
import ZaloZnsService from '../services/ZaloZnsService.js';


const pinResetTokens = {};

const normalizePhone = (raw) => {
  const value = String(raw || '').replace(/[^\d+]/g, '');
  if (value.startsWith('+84')) return value;
  if (value.startsWith('84')) return `+${value}`;
  if (value.startsWith('0')) return `+84${value.slice(1)}`;
  return value;
};

const getAccountPhone = (user, requestedPhone) => {
  const accountPhone = normalizePhone(user?.phone);
  const requested = requestedPhone ? normalizePhone(requestedPhone) : accountPhone;
  if (!accountPhone) return { error: 'Tài khoản chưa có số điện thoại để nhận OTP' };
  if (requested !== accountPhone) {
    return { error: 'Chỉ có thể gửi OTP tới số điện thoại của tài khoản đang đăng nhập' };
  }
  return { phone: accountPhone };
};

export const PinController = {
  async requestResetPin(req, res) {
    try {
      const { email } = req.body;
      if (!email) return res.status(400).json({ error: 'Vui lòng nhập email' });
      const user = await User.findOne({ where: { email } });
      if (!user) return res.status(404).json({ error: 'Không tìm thấy user với email này' });
      if (!user.is_active) return res.status(400).json({ error: 'Tài khoản đã bị khóa' });
      const token = crypto.randomBytes(32).toString('hex');
      pinResetTokens[token] = {
        userId: user.id,
        expires: Date.now() + 15 * 60 * 1000
      };

      await emailService.sendResetPinEmail(user.email, token, user.full_name);

      res.json({ success: true, message: 'Đã gửi email hướng dẫn đặt lại mã PIN. Vui lòng kiểm tra hộp thư.' });
    } catch (err) {
      res.status(500).json({ error: 'Internal server error' });
    }
  },

  async resetPin(req, res) {
    try {
      const { token, pin, confirm_pin } = req.body;
      if (!token || !pin || !confirm_pin) return res.status(400).json({ error: 'Thiếu thông tin' });
      if (pin !== confirm_pin) return res.status(400).json({ error: 'PIN và xác nhận PIN không khớp' });
      if (!pinHelpers.validatePinFormat(pin)) return res.status(400).json({ error: 'PIN phải là 4 chữ số' });
      const strengthCheck = pinHelpers.validatePinStrength(pin);
      if (!strengthCheck.valid) return res.status(400).json({ error: strengthCheck.message });
      const resetData = pinResetTokens[token];
      if (!resetData || resetData.expires < Date.now()) {
        return res.status(400).json({ error: 'Token không hợp lệ hoặc đã hết hạn' });
      }
      const user = await User.findByPk(resetData.userId);
      if (!user) return res.status(404).json({ error: 'User không tồn tại' });

      const hashedPin = await pinHelpers.hashPin(pin);
      await user.update({ pin: hashedPin, pin_enabled: true });
      delete pinResetTokens[token];

      res.json({ success: true, message: 'Đặt lại mã PIN thành công' });
    } catch (err) {
      res.status(500).json({ error: 'Internal server error' });
    }
  },
  async setupPin(req, res) {
    try {
      const { pin, confirm_pin } = req.body;

      if (!pin || !confirm_pin) {
        return res.status(400).json({ error: 'Vui lòng nhập PIN và xác nhận PIN' });
      }

      if (pin !== confirm_pin) {
        return res.status(400).json({ error: 'PIN và xác nhận PIN không khớp' });
      }

      if (!pinHelpers.validatePinFormat(pin)) {
        return res.status(400).json({ error: 'PIN phải là 4 chữ số' });
      }

      const strengthCheck = pinHelpers.validatePinStrength(pin);
      if (!strengthCheck.valid) {
        return res.status(400).json({ error: strengthCheck.message });
      }

      const user = await User.findByPk(req.user.id);
      if (!user) {
        return res.status(404).json({ error: 'User không tồn tại' });
      }

      if (user.pin) {
        return res.status(400).json({ error: 'PIN đã được thiết lập. Vui lòng sử dụng chức năng đổi PIN' });
      }

      const hashedPin = await pinHelpers.hashPin(pin);
      await user.update({
        pin: hashedPin,
        pin_enabled: true
      });

      res.json({
        success: true,
        message: 'Thiết lập PIN thành công',
        data: {
          pin_enabled: true,
          has_pin: true
        }
      });
    } catch (err) {
      res.status(500).json({ error: 'Internal server error' });
    }
  },

  async changePin(req, res) {
    try {
      const { current_pin, new_pin, confirm_new_pin } = req.body;

      if (!current_pin || !new_pin || !confirm_new_pin) {
        return res.status(400).json({ error: 'Vui lòng nhập đầy đủ thông tin' });
      }

      if (new_pin !== confirm_new_pin) {
        return res.status(400).json({ error: 'PIN mới và xác nhận PIN không khớp' });
      }

      if (!pinHelpers.validatePinFormat(new_pin)) {
        return res.status(400).json({ error: 'PIN mới phải là 4 chữ số' });
      }

      const strengthCheck = pinHelpers.validatePinStrength(new_pin);
      if (!strengthCheck.valid) {
        return res.status(400).json({ error: strengthCheck.message });
      }

      const user = await User.scope('withPin').findByPk(req.user.id);
      if (!user || !user.pin) {
        return res.status(400).json({ error: 'Chưa thiết lập PIN. Vui lòng thiết lập PIN trước' });
      }

      const currentPinValid = await bcrypt.compare(current_pin.toString(), user.pin);
      if (!currentPinValid) {
        return res.status(400).json({ error: 'PIN hiện tại không chính xác' });
      }

      const sameAsOld = await bcrypt.compare(new_pin.toString(), user.pin);
      if (sameAsOld) {
        return res.status(400).json({ error: 'PIN mới phải khác PIN hiện tại' });
      }

      const hashedNewPin = await pinHelpers.hashPin(new_pin);
      await user.update({ pin: hashedNewPin });

      res.json({
        success: true,
        message: 'Đổi PIN thành công'
      });
    } catch (err) {
      res.status(500).json({ error: 'Internal server error' });
    }
  },

  async requestResetPinOtp(req, res) {
    try {
      const user = await User.findByPk(req.user.id, { attributes: ['id', 'phone', 'is_active'] });
      if (!user || !user.is_active) return res.status(404).json({ success: false, message: 'Tài khoản không tồn tại hoặc đã bị khóa' });
      const accountPhone = getAccountPhone(user, req.body?.phone);
      if (accountPhone.error) return res.status(400).json({ success: false, message: accountPhone.error });
      const phone = accountPhone.phone;

      const code = await createPhoneOtp(phone);
      const sent = await ZaloZnsService.sendOtp(phone, code);
      const devReturn =
        process.env.OTP_DEV_RETURN === 'true' ||
        (process.env.NODE_ENV !== 'production' && sent.notConfigured);
      if (!sent.success && !devReturn) {
        return res.status(502).json({ success: false, message: sent.message || 'Không gửi được OTP qua Zalo' });
      }
      return res.json({
        success: true,
        message: 'Đã gửi OTP đặt lại mã PIN',
        ...(devReturn ? { dev_otp: code } : {}),
      });
    } catch (err) {
      console.error('requestResetPinOtp error:', err);
      return res.status(500).json({ success: false, message: 'Lỗi máy chủ khi gửi OTP đặt lại PIN' });
    }
  },

  async resetPinByOtp(req, res) {
    try {
      const { code, pin, confirm_pin } = req.body || {};
      if (!code || !pin || !confirm_pin) return res.status(400).json({ success: false, message: 'Thiếu OTP hoặc mã PIN mới' });
      if (String(pin) !== String(confirm_pin)) return res.status(400).json({ success: false, message: 'PIN và xác nhận PIN không khớp' });
      if (!pinHelpers.validatePinFormat(pin)) return res.status(400).json({ success: false, message: 'PIN phải là 4 chữ số' });
      const strength = pinHelpers.validatePinStrength(pin);
      if (!strength.valid) return res.status(400).json({ success: false, message: strength.message });

      const user = await User.findByPk(req.user.id, { attributes: ['id', 'phone', 'is_active'] });
      if (!user || !user.is_active) return res.status(404).json({ success: false, message: 'Tài khoản không tồn tại hoặc đã bị khóa' });
      const accountPhone = getAccountPhone(user, req.body?.phone);
      if (accountPhone.error) return res.status(400).json({ success: false, message: accountPhone.error });
      const phone = accountPhone.phone;
      const verified = await verifyPhoneOtp(phone, code);
      if (!verified.success) return res.status(400).json({ success: false, message: verified.message });

      const hashedPin = await pinHelpers.hashPin(pin);
      await User.update({ pin: hashedPin, pin_enabled: true }, { where: { id: user.id } });
      pinLockout.reset(user.id);
      return res.json({ success: true, message: 'Đặt lại mã PIN thành công' });
    } catch (err) {
      console.error('resetPinByOtp error:', err);
      return res.status(500).json({ success: false, message: 'Lỗi máy chủ khi đặt lại PIN' });
    }
  },

  async togglePin(req, res) {
    try {
      const { pin_enabled, pin } = req.body;

      if (typeof pin_enabled !== 'boolean') {
        return res.status(400).json({ error: 'Vui lòng cung cấp trạng thái pin_enabled (true/false)' });
      }

      const user = await User.scope('withPin').findByPk(req.user.id);
      if (!user) {
        return res.status(404).json({ error: 'User không tồn tại' });
      }

      if (pin_enabled && !user.pin) {
        return res.status(400).json({ 
          error: 'Vui lòng thiết lập PIN trước khi bật chức năng bảo mật PIN'
        });
      }

      if (!pin_enabled && user.pin && user.pin_enabled) {
        if (!pin) {
          return res.status(400).json({ 
            error: 'Vui lòng nhập PIN để tắt chức năng bảo mật PIN'
          });
        }

        const pinValid = await bcrypt.compare(pin.toString(), user.pin);
        if (!pinValid) {
          return res.status(400).json({ error: 'PIN không chính xác' });
        }
      }

      await user.update({ pin_enabled });

      res.json({
        success: true,
        message: pin_enabled ? 'Đã bật chức năng bảo mật PIN' : 'Đã tắt chức năng bảo mật PIN',
        data: {
          pin_enabled,
          has_pin: !!user.pin
        }
      });
    } catch (err) {
      res.status(500).json({ error: 'Internal server error' });
    }
  },

  async getPinStatus(req, res) {
    try {
     const user = await User.scope('withPin').findByPk(req.user.id);
      if (!user) {
        return res.status(404).json({ error: 'User không tồn tại' });
      }

      res.json({
        success: true,
        data: {
          has_pin: !!user.pin,
          pin_enabled: user.pin_enabled,
          can_enable_pin: !!user.pin,
          security_level: user.pin && user.pin_enabled ? 'high' : user.pin ? 'medium' : 'low'
        }
      });
    } catch (err) {
      res.status(500).json({ error: 'Internal server error' });
    }
  },

  async verifyPin(req, res) {
    try {
      const { pin } = req.body;

      if (!pin) {
        return res.status(400).json({ error: 'Vui lòng nhập PIN' });
      }

      const user = await User.scope('withPin').findByPk(req.user.id);
      if (!user || !user.pin) {
        return res.status(400).json({ error: 'Chưa thiết lập PIN' });
      }

      const lock = pinLockout.check(req.user.id);
      if (lock.locked) {
        return res.status(429).json({ error: lock.message });
      }

      const pinValid = await bcrypt.compare(pin.toString(), user.pin);
      if (!pinValid) {
        const remaining = pinLockout.fail(req.user.id);
        return res.status(400).json({ error: remaining > 0 ? `PIN không chính xác. Còn ${remaining} lần thử.` : 'PIN không chính xác.' });
      }
      pinLockout.reset(req.user.id);

      res.json({
        success: true,
        message: 'PIN chính xác',
        data: {
          verified: true,
          timestamp: new Date()
        }
      });
    } catch (err) {
      res.status(500).json({ error: 'Internal server error' });
    }
  },

  async removePin(req, res) {
    try {
      const { pin } = req.body;

      if (!pin) {
        return res.status(400).json({ error: 'Vui lòng nhập PIN hiện tại để xóa' });
      }

      const user = await User.scope('withPin').findByPk(req.user.id);
      if (!user || !user.pin) {
        return res.status(400).json({ error: 'Chưa có PIN để xóa' });
      }

      const pinValid = await bcrypt.compare(pin.toString(), user.pin);
      if (!pinValid) {
        return res.status(400).json({ error: 'PIN không chính xác' });
      }

      await user.update({
        pin: null,
        pin_enabled: false
      });

      res.json({
        success: true,
        message: 'Đã xóa PIN thành công',
        data: {
          has_pin: false,
          pin_enabled: false
        }
      });
    } catch (err) {
      res.status(500).json({ error: 'Internal server error' });
    }
  }
};
