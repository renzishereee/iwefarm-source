import crypto from 'crypto';
import axios from 'axios';
import { SePayPgClient } from 'sepay-pg-node';

class SePayService {
  constructor() {
    this.initClient();
  }

  initClient() {
    const env = process.env.SEPAY_ENV || (process.env.NODE_ENV === 'production' ? 'production' : 'sandbox');
    const merchantId = process.env.SEPAY_MERCHANT_ID || (env === 'production' ? '' : 'SP-TEST-XXXXXXXX');
    const secretKey = process.env.SEPAY_SECRET_KEY || (env === 'production' ? '' : 'spsk_test_xxxxxxxxxxqE2z5EFvH8MBUj9ZMbHr3EN');

    try {
      if (!['sandbox', 'production'].includes(env)) {
        throw new Error(`Invalid SEPAY_ENV: ${env}`);
      }
      if (!merchantId || !secretKey) {
        throw new Error('SEPAY_MERCHANT_ID and SEPAY_SECRET_KEY are required.');
      }
      if (env === 'production' && (/^SP-TEST/i.test(merchantId) || /^spsk_test/i.test(secretKey))) {
        throw new Error('Production SePay cannot use sandbox merchant or secret credentials.');
      }

      this.client = new SePayPgClient({
        env,
        merchant_id: merchantId,
        secret_key: secretKey,
      });
      console.log(`✅ SePay client initialized successfully in [${env}] mode.`);
    } catch (err) {
      console.error('❌ Failed to initialize SePayPgClient:', err);
    }
  }

  getCheckoutFields(order, options = {}) {
    if (!this.client) {
      this.initClient();
    }
    const backendUrl = process.env.BACKEND_URL || 'http://localhost:8081';
    const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';

    const callbackParams = new URLSearchParams({ orderId: String(order.id) });
    if (options.source === 'app') {
      callbackParams.set('source', 'app');
    }
    const successUrl = `${backendUrl}/api/payments/sepay/callback?${callbackParams.toString()}`;
    const cancelUrl = `${clientUrl}/orders/${order.id}`;

    return this.client.checkout.initOneTimePaymentFields({
      operation: 'PURCHASE',
      payment_method: 'BANK_TRANSFER',
      order_invoice_number: order.order_no,
      order_amount: order.total_amount,
      currency: 'VND',
      order_description: `Thanh toan don hang ${order.order_no}`,
      success_url: successUrl,
      cancel_url: cancelUrl,
    });
  }

  getCheckoutUrl() {
    if (!this.client) {
      this.initClient();
    }
    return this.client.checkout.initCheckoutUrl();
  }

  getApiBaseUrl() {
    const env = process.env.SEPAY_ENV || (process.env.NODE_ENV === 'production' ? 'production' : 'sandbox');
    return env === 'sandbox'
      ? 'https://pgapi-sandbox.sepay.vn/v1'
      : 'https://pgapi.sepay.vn/v1';
  }

  async sepayApiGet(path, params = undefined) {
    const merchantId = process.env.SEPAY_MERCHANT_ID;
    const secretKey = process.env.SEPAY_SECRET_KEY;
    if (!merchantId || !secretKey) return { ok: false, status: 0, data: null };
    const auth = Buffer.from(`${merchantId}:${secretKey}`).toString('base64');
    const resp = await axios({
      method: 'GET',
      url: `${this.getApiBaseUrl()}/${path}`,
      params,
      timeout: 10000,
      validateStatus: () => true,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Basic ${auth}`,
      },
    });
    return { ok: resp.status >= 200 && resp.status < 300, status: resp.status, data: resp.data };
  }

  retrieveOrder(orderInvoiceNumber) {
    return this.sepayApiGet(`order/detail/${encodeURIComponent(orderInvoiceNumber)}`);
  }

  searchOrders(query) {
    return this.sepayApiGet('order', { q: query });
  }

  verifyWebhook(headers, rawBody) {
    const webhookKey = process.env.SEPAY_WEBHOOK_KEY || process.env.SEPAY_WEBHOOK_SECRET;
    if (!webhookKey) {
      if (process.env.SEPAY_ALLOW_INSECURE_WEBHOOK === 'true') {
        console.warn('⚠️ SEPAY_WEBHOOK_KEY chưa cấu hình — BỎ QUA xác thực webhook (chỉ dev, do SEPAY_ALLOW_INSECURE_WEBHOOK=true).');
        return true;
      }
      console.error('❌ SEPAY_WEBHOOK_KEY chưa cấu hình — từ chối webhook (fail-closed).');
      return false;
    }

    const signatureHeader =
      headers['x-sepay-signature'] ||
      headers['sepay-signature'] ||
      headers['x-signature'];
    const timestampHeader =
      headers['x-sepay-timestamp'] ||
      headers['sepay-timestamp'] ||
      headers['x-timestamp'];

    if (!signatureHeader || !timestampHeader) {
      const relevantHeaders = Object.keys(headers || {})
        .filter((key) => /sepay|signature|timestamp|webhook/i.test(key))
        .sort();
      console.warn('⚠️ SePay webhook signature headers missing', {
        hasSignatureHeader: Boolean(signatureHeader),
        hasTimestampHeader: Boolean(timestampHeader),
        relevantHeaders,
        rawBodyLength: rawBody?.length || 0,
      });
      return false;
    }

    try {
      const timestamp = Number(timestampHeader);
      if (!Number.isFinite(timestamp) || Math.abs(Date.now() / 1000 - timestamp) > 300) {
        console.warn('⚠️ SePay webhook timestamp invalid', {
          timestampHeader,
          serverTimestamp: Math.floor(Date.now() / 1000),
          rawBodyLength: rawBody?.length || 0,
        });
        return false;
      }

      const dataString = `${timestampHeader}.${rawBody}`;
      const expectedSignature = `sha256=${crypto
        .createHmac('sha256', webhookKey)
        .update(dataString)
        .digest('hex')}`;

      const normalizedSignature = signatureHeader.startsWith('sha256=')
        ? signatureHeader
        : `sha256=${signatureHeader}`;

      const expectedBuffer = Buffer.from(expectedSignature);
      const signatureBuffer = Buffer.from(normalizedSignature);

      const isValid =
        expectedBuffer.length === signatureBuffer.length &&
        crypto.timingSafeEqual(expectedBuffer, signatureBuffer);

      if (!isValid) {
        console.warn('⚠️ SePay webhook signature mismatch', {
          expectedLength: expectedBuffer.length,
          receivedLength: signatureBuffer.length,
          receivedHasSha256Prefix: signatureHeader.startsWith('sha256='),
          rawBodyLength: rawBody?.length || 0,
        });
      }

      return isValid;
    } catch (error) {
      console.error('Error verifying webhook signature:', error);
      return false;
    }
  }
}

export default new SePayService();
