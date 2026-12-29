import {
  calculateBonusTreeReward,
  getBonusTreePromoConfig,
} from '../services/BonusTreePromoService.js';

export const getBonusTreePromo = async (req, res) => {
  try {
    const config = await getBonusTreePromoConfig();
    return res.json({ success: true, data: config });
  } catch (error) {
    console.error('getBonusTreePromo error:', error);
    return res.status(500).json({ success: false, message: 'Không lấy được thông tin khuyến mãi' });
  }
};

export const previewBonusTreePromo = async (req, res) => {
  try {
    const total = Number(req.body?.total);
    if (!Number.isFinite(total) || total < 0 || !Array.isArray(req.body?.lines)) {
      return res.status(400).json({ success: false, message: 'Dữ liệu xem trước khuyến mãi không hợp lệ' });
    }
    const config = await getBonusTreePromoConfig();
    const data = calculateBonusTreeReward({
      total,
      lines: req.body.lines,
      config,
      paymentMethodCode: req.body?.payment_method,
    });
    return res.json({ success: true, data });
  } catch (error) {
    console.error('previewBonusTreePromo error:', error);
    return res.status(500).json({ success: false, message: 'Không tính được khuyến mãi' });
  }
};
