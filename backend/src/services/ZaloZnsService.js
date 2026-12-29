import { Setting } from '../models/index.js';

const OAUTH_URL = 'https://oauth.zaloapp.com/v4/oa/access_token';
const ZNS_URL = 'https://business.openapi.zalo.me/message/template';
let tokenRefreshPromise = null;

const readConfig = async () => {
  try {
    const s = await Setting.findOne({ where: { key: 'zalo_config' } });
    if (!s || !s.value) return null;
    return typeof s.value === 'string' ? JSON.parse(s.value) : s.value;
  } catch (e) {
    console.error('zalo_config lỗi parse:', e.message);
    return null;
  }
};

const saveConfig = async (cfg) => {
  const v = JSON.stringify(cfg);
  const [s, created] = await Setting.findOrCreate({ where: { key: 'zalo_config' }, defaults: { value: v } });
  if (!created) await s.update({ value: v });
};

class ZaloZnsService {
  isConfigured(cfg) {
    return !!(cfg && cfg.app_id && cfg.secret_key && cfg.oa_refresh_token && cfg.otp_template_id);
  }

  async getAccessToken() {
    const cfg = await readConfig();
    if (!this.isConfigured(cfg)) return { success: false, notConfigured: true, message: 'Zalo ZNS chưa cấu hình' };
    const now = Date.now();
    if (cfg.oa_access_token && cfg.token_expires_at && now < Number(cfg.token_expires_at) - 60000) {
      return { success: true, accessToken: cfg.oa_access_token };
    }

    if (tokenRefreshPromise) return tokenRefreshPromise;

    tokenRefreshPromise = this.refreshAccessToken(cfg, now);
    try {
      return await tokenRefreshPromise;
    } finally {
      tokenRefreshPromise = null;
    }
  }

  async refreshAccessToken(cfg, now = Date.now()) {
    try {
      const body = new URLSearchParams({ refresh_token: cfg.oa_refresh_token, app_id: String(cfg.app_id), grant_type: 'refresh_token' });
      const resp = await fetch(OAUTH_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded', secret_key: cfg.secret_key },
        body,
      });
      const data = await resp.json();
      if (!data || !data.access_token) {
        const message = data?.error_description || data?.error_name || data?.error || 'Refresh access_token thất bại';
        const invalidRefreshToken = /invalid refresh token/i.test(String(message));
        return {
          success: false,
          code: invalidRefreshToken ? 'INVALID_REFRESH_TOKEN' : 'ZALO_TOKEN_REFRESH_FAILED',
          message,
          raw: data,
        };
      }
      cfg.oa_access_token = data.access_token;
      if (data.refresh_token) cfg.oa_refresh_token = data.refresh_token;
      cfg.token_expires_at = now + (Number(data.expires_in || 3600) * 1000);
      await saveConfig(cfg);
      return { success: true, accessToken: data.access_token };
    } catch (e) {
      return { success: false, code: 'ZALO_TOKEN_REFRESH_FAILED', message: e.message };
    }
  }

  async sendOtp(phoneE164, otp) {
    const cfg = await readConfig();
    if (!this.isConfigured(cfg)) return { success: false, notConfigured: true, message: 'Zalo ZNS chưa cấu hình' };
    const tok = await this.getAccessToken();
    if (!tok.success) {
      return {
        success: false,
        notConfigured: tok.notConfigured,
        code: tok.code,
        message: tok.message || 'Không lấy được access_token',
      };
    }

    const phone = String(phoneE164).replace(/^\+/, '');
    const paramName = cfg.otp_param_name || 'otp';
    const payload = { phone, template_id: String(cfg.otp_template_id), template_data: { [paramName]: String(otp) } };
    try {
      const resp = await fetch(ZNS_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', access_token: tok.accessToken },
        body: JSON.stringify(payload),
      });
      const data = await resp.json();
      if (data && Number(data.error) === 0) return { success: true, raw: data };
      return { success: false, message: data?.message || 'ZNS gửi thất bại', raw: data };
    } catch (e) {
      return { success: false, message: e.message };
    }
  }
}

export default new ZaloZnsService();
