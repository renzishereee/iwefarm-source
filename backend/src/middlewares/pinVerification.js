import bcrypt from "bcrypt";
import { User } from "../models/User.js";
import { Order } from "../models/Order.js";
import { PaymentMethod } from "../models/PaymentMethod.js";

const PIN_MAX_ATTEMPTS = 5;
const PIN_LOCK_MS = 15 * 60 * 1000;
const pinAttempts = new Map();

export const pinLockout = {
  check(userId) {
    const rec = pinAttempts.get(userId);
    if (rec && rec.lockedUntil && rec.lockedUntil > Date.now()) {
      const mins = Math.ceil((rec.lockedUntil - Date.now()) / 60000);
      return { locked: true, message: `Nhập sai mã PIN quá nhiều lần. Vui lòng thử lại sau ${mins} phút.` };
    }
    return { locked: false };
  },
  fail(userId) {
    const rec = pinAttempts.get(userId) || { count: 0, lockedUntil: 0 };
    rec.count += 1;
    let remaining = PIN_MAX_ATTEMPTS - rec.count;
    if (rec.count >= PIN_MAX_ATTEMPTS) {
      rec.lockedUntil = Date.now() + PIN_LOCK_MS;
      rec.count = 0;
      remaining = 0;
    }
    pinAttempts.set(userId, rec);
    return remaining;
  },
  reset(userId) {
    pinAttempts.delete(userId);
  },
};

export const pinVerification = {
  checkPinRequired: async (req, res, next) => {
    try {
      const user = await User.scope("withPin").findByPk(req.user.id);
      if (!user) {
        return res.status(404).json({ error: "User không tồn tại" });
      }

      if (user.pin_enabled && user.pin) {
        req.pinRequired = true;
        req.userPinData = {
          hasPin: true,
          pinEnabled: true,
        };
      } else {
        req.pinRequired = false;
        req.userPinData = {
          hasPin: !!user.pin,
          pinEnabled: user.pin_enabled,
        };
      }

      next();
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  },

  verifyPin: async (req, res, next) => {
    try {
      const { pin } = req.body;

      if (!req.pinRequired) {
        return next();
      }

      if (!pin) {
        return res.status(400).json({
          error: "Vui lòng nhập mã PIN để thực hiện giao dịch",
          pin_required: true,
        });
      }

      const user = await User.scope("withPin").findByPk(req.user.id);
      if (!user || !user.pin) {
        return res.status(400).json({ error: "Mã PIN chưa được thiết lập" });
      }

      const lock = pinLockout.check(req.user.id);
      if (lock.locked) {
        return res.status(429).json({ error: lock.message });
      }

      const pinValid = await bcrypt.compare(pin.toString(), user.pin);
      if (!pinValid) {
        const remaining = pinLockout.fail(req.user.id);
        return res.status(400).json({
          error: remaining > 0 ? `Mã PIN không chính xác. Còn ${remaining} lần thử.` : "Mã PIN không chính xác.",
        });
      }
      pinLockout.reset(req.user.id);

      next();
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  },

  requirePin: async (req, res, next) => {
    try {
      await pinVerification.checkPinRequired(req, res, () => {
        pinVerification.verifyPin(req, res, next);
      });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  },

  pinForOrderPayment: async (req, res, next) => {
    try {
      const requested = String(req.body?.method || req.body?.payment_method_code || "").toLowerCase();
      if (["vnpay", "bank", "transfer", "banking"].includes(requested)) return next();
      const orderId = Number.parseInt(req.params.id, 10);
      const order = Number.isInteger(orderId) && orderId > 0
        ? await Order.findByPk(orderId, { attributes: ["id", "payment_method_id"] })
        : null;
      const method = order?.payment_method_id
        ? await PaymentMethod.findByPk(order.payment_method_id, { attributes: ["id", "code"] })
        : null;
      if (String(method?.code || "").toLowerCase() !== "point") return next();
      return pinVerification.optionalPin(req, res, next);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  },

  optionalPin: async (req, res, next) => {
    try {
      const { pin } = req.body;
      const user = await User.scope("withPin").findByPk(req.user.id);

      if (!user) {
        return res.status(404).json({ error: "User không tồn tại" });
      }

      if (!user.pin_enabled || !user.pin) {
        req.pinVerified = false;
        return next();
      }

      if (!pin) {
        return res.status(400).json({
          error: "Vui lòng nhập mã PIN để thực hiện giao dịch",
          pin_required: true,
        });
      }

      const lock = pinLockout.check(req.user.id);
      if (lock.locked) {
        return res.status(429).json({ error: lock.message });
      }

      const userWithPin = await User.scope("withPin").findByPk(req.user.id);
      const pinValid = await bcrypt.compare(pin.toString(), userWithPin.pin);
      if (!pinValid) {
        const remaining = pinLockout.fail(req.user.id);
        return res.status(400).json({
          error: remaining > 0 ? `Mã PIN không chính xác. Còn ${remaining} lần thử.` : "Mã PIN không chính xác.",
        });
      }
      pinLockout.reset(req.user.id);

      req.pinVerified = true;
      next();
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  },
};

export const pinHelpers = {
  hashPin: async (pin) => {
    return await bcrypt.hash(pin.toString(), 10);
  },

  validatePinFormat: (pin) => {
    if (pin === undefined || pin === null) return false;
    const pinStr = pin.toString();
    return /^\d{4}$/.test(pinStr);
  },

  validatePinStrength: (pin) => {
    if (pin === undefined || pin === null) {
      return { valid: false, message: "PIN phải là 4 chữ số" };
    }
    const pinStr = pin.toString();

    if (/^(\d)\1{3}$/.test(pinStr)) {
      return {
        valid: false,
        message: "PIN không được chứa toàn bộ số giống nhau",
      };
    }

    const increasing = "0123456789";
    const decreasing = "9876543210";
    for (let i = 0; i <= 6; i++) {
      if (
        increasing.substring(i, i + 4) === pinStr ||
        decreasing.substring(i, i + 4) === pinStr
      ) {
        return {
          valid: false,
          message: "PIN không được là dãy số tăng/giảm dần",
        };
      }
    }

    return { valid: true };
  },
};
