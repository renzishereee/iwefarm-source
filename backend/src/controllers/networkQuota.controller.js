import { User, AgentQuota, AuditLog } from '../models/index.js';
import { getQuotaProgress } from '../services/QuotaService.js';

export const getMyProgress = async (req, res) => {
  try {
    const me = await User.findOne({ where: { id: req.user.id }, attributes: ['id', 'agent_role'], raw: true });
    if (!me) return res.status(401).json({ success: false, message: 'Không xác thực user' });
    const progress = await getQuotaProgress(me);
    return res.json({ success: true, data: progress });
  } catch (error) {
    console.error('getMyProgress error:', error);
    return res.status(500).json({ success: false, message: 'Lỗi server khi lấy tiến độ chỉ tiêu' });
  }
};

export const listQuotas = async (req, res) => {
  try {
    const quotas = await AgentQuota.findAll({ order: [['agent_role', 'ASC']], raw: true });
    return res.json({ success: true, data: quotas });
  } catch (error) {
    console.error('listQuotas error:', error);
    return res.status(500).json({ success: false, message: 'Lỗi server khi lấy cấu hình chỉ tiêu' });
  }
};

export const updateQuota = async (req, res) => {
  try {
    const id = Number(req.params.id);
    const quota = await AgentQuota.findByPk(id);
    if (!quota) return res.status(404).json({ success: false, message: 'Không tìm thấy chỉ tiêu' });

    const patch = {};
    if (req.body.target_amount != null) {
      const v = Number(req.body.target_amount);
      if (!Number.isFinite(v) || v < 0) return res.status(400).json({ success: false, message: 'target_amount không hợp lệ' });
      patch.target_amount = Math.round(v);
    }
    if (req.body.warn_threshold_percent != null) {
      const v = Number(req.body.warn_threshold_percent);
      if (!Number.isInteger(v) || v < 0 || v > 100) return res.status(400).json({ success: false, message: 'warn_threshold_percent 0-100' });
      patch.warn_threshold_percent = v;
    }
    if (req.body.risk_days_left != null) {
      const v = Number(req.body.risk_days_left);
      if (!Number.isInteger(v) || v < 0 || v > 90) return res.status(400).json({ success: false, message: 'risk_days_left 0-90' });
      patch.risk_days_left = v;
    }
    if (req.body.is_active != null) patch.is_active = !!req.body.is_active;
    patch.updated_by = req.user.id;
    patch.updated_at = new Date();

    const before = { target_amount: quota.target_amount, warn_threshold_percent: quota.warn_threshold_percent, is_active: quota.is_active };
    await quota.update(patch);
    await AuditLog.create({ action: 'quota.update', actor_id: req.user.id, target: `quota:${id}`, meta: { before, after: patch } });
    return res.json({ success: true, data: quota, message: 'Đã cập nhật chỉ tiêu' });
  } catch (error) {
    console.error('updateQuota error:', error);
    return res.status(500).json({ success: false, message: 'Lỗi server khi cập nhật chỉ tiêu' });
  }
};
