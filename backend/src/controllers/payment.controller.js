import crypto from 'crypto';
import sePayService from '../services/SePayService.js';
import {
  Order,
  User,
  OrderItem,
  Setting,
  Wallet,
  Transaction,
  MasterWalletLog,
  UnmatchedTransaction,
} from '../models/index.js';
import { Product } from '../models/Product.js';
import { PaymentMethod } from '../models/PaymentMethod.js';
import { ProcessedGinsengProduct } from '../models/ProcessedGinsengProduct.js';
import BonusTreePromoService from '../services/BonusTreePromoService.js';
import { CommissionService } from '../services/CommissionService.js';
import { RankService } from '../services/RankService.js';
import { NotificationService } from '../services/NotificationService.js';
import EmailService from '../services/EmailService.js';
import { sendAndPersistToUser } from '../helpers/notificationHelper.js';
import { notifyAdminsAndProvidersOrderPaidSafely } from '../helpers/orderPaidAdminNotifier.js';
import { UserSales } from '../models/UserSales.js';
import ProductServiceManager from '../services/ProductServiceManager.js';
import { FirstVerifiedFreeTreeCampaignService } from '../services/FirstVerifiedFreeTreeCampaignService.js';
import {
  finalizeOrderProductReservations,
  PRODUCT_INVENTORY_STATUS,
} from '../services/ProductInventoryService.js';
import { sequelize } from '../config/database.js';
import socketService from '../services/socketService.js';
import { Op } from 'sequelize';

const generateUniqueSlug = async (baseName, baseSlug, count) => {
  const existingProducts = await Product.findAll({
    where: {
      slug: { [Op.like]: `${baseSlug}-%` },
    },
    attributes: ['slug'],
  });
  let maxIndex = 0;
  const regex = new RegExp(`^${baseSlug}-(\\d+)$`);
  existingProducts.forEach((p) => {
    const match = p.slug.match(regex);
    if (match) {
      const num = parseInt(match[1]);
      if (num > maxIndex) maxIndex = num;
    }
  });
  const slugs = [];
  for (let i = 1; i <= count; i++) {
    slugs.push(`${baseSlug}-${maxIndex + i}`);
  }
  return slugs;
};

const formatCurrency = (amount) =>
  new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
  }).format(Number(amount) || 0);

const DEFAULT_SEPAY_IPS = ['172.236.138.20', '171.244.35.2'];
const getSepayAllowedIps = () => {
  const raw = (process.env.SEPAY_IPN_ALLOWED_IPS || '').trim();
  if (raw.toLowerCase() === 'off') return null;
  if (!raw) return DEFAULT_SEPAY_IPS;
  return raw.split(',').map((s) => s.trim()).filter(Boolean);
};
const getRequestIps = (req) => {
  const xff = String(req.headers['x-forwarded-for'] || '')
    .split(',').map((s) => s.trim()).filter(Boolean);
  return [req.ip, req.socket?.remoteAddress, ...xff]
    .filter(Boolean)
    .map((ip) => String(ip).replace(/^::ffff:/, ''));
};
const isTrustedSepayIp = (req) => {
  const allow = getSepayAllowedIps();
  if (!allow) return true;
  return getRequestIps(req).some((ip) => allow.includes(ip));
};
const hasValidSepayIpnSignature = (req) => {
  const key = process.env.SEPAY_IPN_WEBHOOK_KEY;
  if (!key) return false;
  try {
    const sig = req.headers['x-sepay-signature'] || req.headers['sepay-signature'] || req.headers['x-signature'];
    if (!sig) return false;
    const raw = req.rawBody || JSON.stringify(req.body || {});
    const ts = req.headers['x-sepay-timestamp'] || req.headers['sepay-timestamp'] || req.headers['x-timestamp'] || '';
    const dataString = ts ? `${ts}.${raw}` : raw;
    const expected = crypto.createHmac('sha256', key).update(dataString).digest('hex');
    const received = String(sig).replace(/^sha256=/, '');
    const a = Buffer.from(expected);
    const b = Buffer.from(received);
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  } catch (e) {
    console.warn('SePay IPN signature check error:', e.message);
    return false;
  }
};
const isTrustedSepaySource = (req) => isTrustedSepayIp(req) || hasValidSepayIpnSignature(req);

const sendAppPaymentReturnPage = (res, orderId, status = 'pending') => {
  const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
  const appUrl = `iwefarm://orders/success/${encodeURIComponent(orderId)}?payment=${encodeURIComponent(status)}`;
  const webUrl =
    status === 'paid' || status === 'completed'
      ? `${clientUrl}/orders/success/${orderId}`
      : `${clientUrl}/orders/${orderId}`;

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  return res.send(`
<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Đang mở IWEFARM...</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; min-height: 100vh; margin: 0; display: flex; align-items: center; justify-content: center; background: #eef8f1; color: #143b2a; }
    .card { width: min(420px, calc(100vw - 32px)); background: white; border-radius: 16px; padding: 28px; box-shadow: 0 12px 32px rgba(20, 59, 42, 0.16); text-align: center; }
    .logo { width: 56px; height: 56px; margin: 0 auto 16px; border-radius: 16px; background: #0f8f3a; color: white; display: flex; align-items: center; justify-content: center; font-weight: 800; }
    h1 { font-size: 22px; margin: 0 0 10px; }
    p { margin: 0 0 18px; line-height: 1.5; color: #52645a; }
    a { display: inline-block; padding: 12px 18px; border-radius: 10px; background: #0f8f3a; color: white; text-decoration: none; font-weight: 700; }
    .secondary { display: block; width: fit-content; margin: 12px auto 0; background: transparent; color: #0f8f3a; }
  </style>
</head>
<body>
  <main class="card">
    <div class="logo">iWE</div>
    <h1>Đang mở lại IWEFARM</h1>
    <p>Thanh toán đã được ghi nhận. Ứng dụng sẽ mở trang chi tiết đơn hàng để cập nhật trạng thái.</p>
    <a href="${appUrl}">Mở ứng dụng</a>
    <a class="secondary" href="${webUrl}">Xem trên web</a>
  </main>
  <script>
    window.location.href = ${JSON.stringify(appUrl)};
    setTimeout(function () {
      var link = document.querySelector('a');
      if (link) link.textContent = 'Mở ứng dụng IWEFARM';
    }, 1200);
  </script>
</body>
</html>
  `);
};

const buildOrderNotificationPayload = async (order, user) => {
  const orderUser = user || await User.findByPk(order.user_id, {
    attributes: ['id', 'full_name', 'email', 'phone'],
  });
  const items = await OrderItem.findAll({
    where: { order_id: order.id },
    include: [
      {
        model: Product,
        attributes: [
          'id',
          'code',
          'name',
          'slug',
          'price',
          'camera_url',
          'camera_username',
          'camera_password',
        ],
      },
      { model: ProcessedGinsengProduct, attributes: ['id', 'name', 'slug', 'price'] },
    ],
  });

  const orderItems = items.map((item) => {
    const product = item.Product || item.ProcessedGinsengProduct;
    const productName = product?.name || product?.code || `Sản phẩm #${item.product_id || item.processed_ginseng_product_id || item.id}`;
    return {
      orderItemId: item.id,
      productId: item.product_id || item.processed_ginseng_product_id,
      productType: item.processed_ginseng_product_id ? 'processed_ginseng_product' : 'product',
      productName,
      productCode: product?.code,
      quantity: item.quantity,
      unitPrice: formatCurrency(item.unit_price),
      totalPrice: formatCurrency(item.total_price),
      cameraUrl: item.Product?.camera_url,
      cameraUsername: item.Product?.camera_username,
      cameraPassword: item.Product?.camera_password,
    };
  });

  const summaryAgg = new Map();
  for (const it of items) {
    const p = it.Product || it.ProcessedGinsengProduct;
    const nm = p?.name || p?.code || `Sản phẩm #${it.product_id || it.processed_ginseng_product_id || it.id}`;
    const cur = summaryAgg.get(nm) || { qty: 0, total: 0 };
    cur.qty += Number(it.quantity) || 0;
    cur.total += Number(it.total_price) || 0;
    summaryAgg.set(nm, cur);
  }
  const itemSummary = [...summaryAgg.entries()]
    .map(([nm, v]) => `${nm} x${v.qty} (${formatCurrency(v.total)})`)
    .join('; ');

  return {
    orderNo: order.order_no,
    totalAmount: formatCurrency(order.total_amount),
    orderId: order.id,
    statusText: order.status,
    customerId: orderUser?.id || order.user_id,
    customerName: order.customer_name || orderUser?.full_name,
    customerPhone: order.customer_phone || orderUser?.phone,
    customerEmail: order.customer_email || orderUser?.email,
    shippingAddress: order.shipping_address,
    createdAt: order.created_at,
    subtotalValue: Number(order.subtotal) || 0,
    vatAmountValue: Number(order.vat_amount) || 0,
    shippingFeeValue: Number(order.shipping_fee) || 0,
    totalAmountValue: Number(order.total_amount) || 0,
    contractUrl: order.terms_document_url,
    contractVersion: order.terms_version,
    itemSummary,
    orderItems,
  };
};

const sendOrderStatusNotification = async (order, user, newStatus) => {
  try {
    let notificationTemplate = null;
    const payload = await buildOrderNotificationPayload(order, user);

    if (newStatus === 'paid') {
      notificationTemplate = NotificationService.createNotificationTemplate(
        'ORDER_PAID',
        payload
      );
    }

    if (notificationTemplate) {
      await sendAndPersistToUser(order.user_id, notificationTemplate);
    }

    if (newStatus === 'paid' && payload.customerEmail) {
      EmailService.sendPaymentSuccessEmail(
        payload.customerEmail,
        payload.customerName,
        payload
      ).catch((emailError) => {
        console.error('Failed to send payment success email:', emailError);
      });
    }
  } catch (error) {
    console.error('Send order status notification error:', error);
  }
};

const parseSePayTransactionDayRange = (transactionDate) => {
  const match = String(transactionDate || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const startUtc = new Date(Date.UTC(year, month - 1, day));
  const endUtc = new Date(startUtc.getTime() + 24 * 60 * 60 * 1000);

  return { startUtc, endUtc };
};

const findUniquePendingQrOrderBySePayPayload = async (payload) => {
  const transferAmount = Number(payload?.transferAmount || 0);
  const dayRange = parseSePayTransactionDayRange(payload?.transactionDate);

  if (!Number.isFinite(transferAmount) || transferAmount <= 0 || !dayRange) {
    return null;
  }

  const candidates = await Order.findAll({
    where: {
      status: 'pending',
      total_amount: transferAmount,
      created_at: {
        [Op.gte]: dayRange.startUtc,
        [Op.lt]: dayRange.endUtc,
      },
    },
    include: [
      {
        model: PaymentMethod,
        attributes: ['id', 'code'],
        where: { code: { [Op.in]: ['vnpay', 'VNPAY'] } },
        required: true,
      },
    ],
    order: [['created_at', 'DESC']],
    limit: 2,
  });

  if (candidates.length === 1) {
    console.log('✅ SePay Webhook matched pending QR order by amount and Vietnam transaction day', {
      orderId: candidates[0].id,
      orderNo: candidates[0].order_no,
      sepayCode: payload?.code,
      transferAmount,
      transactionDate: payload?.transactionDate,
    });
    return candidates[0];
  }

  if (candidates.length > 1) {
    console.warn('⚠️ SePay Webhook: nhiều đơn trùng số tiền + ngày, KHÔNG tự khớp (chờ đối chiếu tay)', {
      sepayCode: payload?.code,
      transferAmount,
      candidateCount: candidates.length,
    });
    return null;
  }

  console.warn('⚠️ SePay Webhook: no pending QR order matches amount and day', {
    sepayCode: payload?.code,
    transferAmount,
    transactionDate: payload?.transactionDate,
    candidateCount: candidates.length,
  });
  return null;
};

const resolveOrderNoBySePayCode = async (payCode) => {
  if (!payCode || !sePayService.client) return null;
  try {
    const resp = await sePayService.searchOrders(payCode);
    const body = resp?.data ?? resp;
    const list = Array.isArray(body) ? body
      : Array.isArray(body?.data) ? body.data
      : Array.isArray(body?.data?.data) ? body.data.data
      : Array.isArray(body?.orders) ? body.orders
      : [];
    const invoices = list
      .map((it) => it?.order_invoice_number || it?.invoice_number || it?.order?.order_invoice_number)
      .filter(Boolean)
      .map(String);
    const unique = [...new Set(invoices)];
    if (unique.length === 1) {
      console.log('✅ SePay Webhook: tra mã PAY ra đơn duy nhất', { payCode, orderNo: unique[0] });
      return unique[0];
    }
    console.warn('⚠️ SePay Webhook: mã PAY không tra ra 1 đơn duy nhất', { payCode, matched: unique.length });
    return null;
  } catch (e) {
    console.error('resolveOrderNoBySePayCode error:', e?.message);
    return null;
  }
};

const recordUnmatchedTransaction = async (payload, note = null) => {
  try {
    const sepayId = payload?.id != null ? Number(payload.id) : null;

    if (sepayId) {
      const existing = await UnmatchedTransaction.findOne({ where: { sepay_id: sepayId } });
      if (existing) return existing;
    }

    return await UnmatchedTransaction.create({
      sepay_id: sepayId,
      gateway: payload?.gateway || null,
      transaction_date: payload?.transactionDate ? new Date(payload.transactionDate) : null,
      account_number: payload?.accountNumber || null,
      sub_account: payload?.subAccount || null,
      code: payload?.code || null,
      content: payload?.content || null,
      transfer_type: payload?.transferType || null,
      transfer_amount: Number(payload?.transferAmount || 0),
      reference_code: payload?.referenceCode || null,
      accumulated: payload?.accumulated != null ? Number(payload.accumulated) : null,
      raw_payload: payload || null,
      status: 'unmatched',
      note,
    });
  } catch (error) {
    console.error('⚠️ recordUnmatchedTransaction error (non-critical):', error.message);
    return null;
  }
};

export const sepayRedirect = async (req, res) => {
  try {
    const { orderId, source } = req.query;
    if (!orderId) {
      return res.status(400).send('<h3>Thiếu thông tin orderId</h3>');
    }

    const order = await Order.findByPk(orderId);
    if (!order) {
      return res.status(404).send('<h3>Không tìm thấy đơn hàng</h3>');
    }

    if (order.status !== 'pending') {
      return res.status(400).send(`<h3>Đơn hàng đã ở trạng thái: ${order.status}</h3>`);
    }

    const fields = sePayService.getCheckoutFields(order, {
      source: source === 'app' ? 'app' : undefined,
    });
    const actionUrl = sePayService.getCheckoutUrl();

    let formInputsHtml = '';
    for (const [key, val] of Object.entries(fields)) {
      formInputsHtml += `      <input type="hidden" name="${key}" value="${val}" />\n`;
    }

    const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';

    const html = `
<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8">
  <title>Đang chuyển hướng thanh toán...</title>
  <style>
    body { font-family: -apple-system, sans-serif; display: flex; justify-content: center; align-items: center; height: 100vh; background-color: #f9f9f9; margin: 0; }
    .container { text-align: center; padding: 2rem; background: white; border-radius: 8px; box-shadow: 0 4px 6px rgba(0,0,0,0.1); max-width: 420px; }
    .loader { border: 4px solid #f3f3f3; border-top: 4px solid #10b981; border-radius: 50%; width: 40px; height: 40px; animation: spin 1s linear infinite; margin: 0 auto 1.5rem; }
    @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
    .error-msg { color: #dc2626; font-weight: 600; margin: 1rem 0; display: none; }
    .btn { display: inline-block; margin-top: 1rem; padding: 10px 24px; background: #10b981; color: white; text-decoration: none; border-radius: 6px; font-weight: 600; }
    .btn:hover { background: #059669; }
  </style>
</head>
<body>
  <div class="container">
    <div id="loading-box">
      <div class="loader"></div>
      <h2>Đang kết nối tới cổng thanh toán...</h2>
      <p>Vui lòng không đóng cửa sổ này.</p>
    </div>
    <div id="error-box" class="error-msg">
      <p>Cổng thanh toán không phản hồi hoặc xảy ra lỗi.</p>
      <p>Vui lòng thử lại hoặc liên hệ hỗ trợ.</p>
      <a class="btn" href="${clientUrl}/orders/${order.id}">Quay lại đơn hàng</a>
    </div>

    <form id="sepay-form" action="${actionUrl}" method="POST">
${formInputsHtml}
    </form>
  </div>

  <script>
    setTimeout(function() {
      var errorBox = document.getElementById('error-box');
      var loadingBox = document.getElementById('loading-box');
      if (loadingBox.style.display !== 'none') {
        loadingBox.style.display = 'none';
        errorBox.style.display = 'block';
      }
    }, 15000);
    document.getElementById('sepay-form').submit();
  </script>
</body>
</html>
    `;

    res.setHeader('Content-Type', 'text/html');
    return res.send(html);
  } catch (error) {
    console.error('SePay Redirect Error:', error);
    return res.status(500).send('<h3>Lỗi máy chủ khi tạo liên kết thanh toán</h3>');
  }
};

const parseSePayOrderConfirmation = (resp, orderTotal) => {
  const body = resp?.data ?? resp ?? {};
  const o = body?.data ?? body ?? {};
  const statusStr = String(
    o.order_status ?? o.status ?? body.order_status ?? body.status ?? ''
  ).toUpperCase();
  const paidValues = [o.paid_amount, o.order_amount, o.amount, body.paid_amount, body.order_amount];
  const paidAmount = Number(paidValues.find((v) => v != null) ?? 0);
  const isPaidStatus = ['CAPTURED', 'COMPLETED', 'PAID', 'SUCCESS', 'SUCCEEDED'].includes(statusStr);
  const amountOk = !(paidAmount > 0 && paidAmount < Number(orderTotal || 0));
  return { paid: isPaidStatus && amountOk, statusStr, paidAmount };
};

async function fullfillOrder(order) {
  const productTransaction = await sequelize.transaction();
  try {
    const lockedOrder = await Order.findByPk(order.id, {
      lock: productTransaction.LOCK.UPDATE,
      transaction: productTransaction,
    });

    if (lockedOrder.status === 'paid' || lockedOrder.status === 'completed') {
      await productTransaction.rollback();
      console.log(`⚠️ Fulfillment skipped: order #${order.id} already ${lockedOrder.status}`);
      return false;
    }

    lockedOrder.status = 'paid';
    lockedOrder.paid_at = lockedOrder.paid_at || new Date();
    if (lockedOrder.type === 'processed_ginseng') {
      lockedOrder.delivery_status = 'preparing';
    }
    await lockedOrder.save({ transaction: productTransaction });
    await FirstVerifiedFreeTreeCampaignService.markOrderClaimed(lockedOrder.id, { transaction: productTransaction });

    await finalizeOrderProductReservations(lockedOrder.id, lockedOrder.user_id, productTransaction);

    const user = await User.findByPk(lockedOrder.user_id, { transaction: productTransaction });
    const wallet = await Wallet.findOne({ where: { user_id: lockedOrder.user_id }, transaction: productTransaction });

    if (wallet) {
    }

    let userSale = await UserSales.findOne({
      where: { user_id: lockedOrder.user_id, type: 'purchase' },
      transaction: productTransaction
    });
    if (userSale) {
      await userSale.increment('amount', { by: lockedOrder.total_amount, transaction: productTransaction });
    } else {
      await UserSales.create({
        user_id: lockedOrder.user_id,
        amount: lockedOrder.total_amount,
        type: 'purchase',
        note: 'Tổng chi tiêu mua hàng',
        product_id: null,
      }, { transaction: productTransaction });
    }

    const orderItems = await OrderItem.findAll({
      where: { order_id: lockedOrder.id },
      transaction: productTransaction,
    });

    for (const item of orderItems) {
      if (item.product_id) {
        const reservedProduct = await Product.findByPk(item.product_id, { transaction: productTransaction });
        if (
          reservedProduct?.parent_product_id &&
          reservedProduct.inventory_status === PRODUCT_INVENTORY_STATUS.SOLD &&
          reservedProduct.user_id === lockedOrder.user_id
        ) {
          try {
            await ProductServiceManager.createService(item, lockedOrder, productTransaction);
          } catch (serviceError) {
            console.error('Failed to create product services:', serviceError);
          }
          continue;
        }

        const originalProduct = await Product.findByPk(item.product_id, {
          lock: true,
          transaction: productTransaction,
        });

        if (originalProduct) {
          const uniqueSlugs = await generateUniqueSlug(
            originalProduct.name,
            originalProduct.slug,
            item.quantity
          );

          for (let i = 0; i < item.quantity; i++) {
            const newProduct = await Product.create({
              name: originalProduct.name,
              slug: uniqueSlugs[i],
              description: originalProduct.description,
              price: originalProduct.price,
              garden_id: originalProduct.garden_id,
              bed_id: originalProduct.bed_id,
              cell_id: null,
              type: originalProduct.type,
              stock: 1,
              age: originalProduct.age,
              images: originalProduct.images,
              is_active: true,
              user_id: lockedOrder.user_id,
              category_id: originalProduct.category_id,
              status: originalProduct.status,
              birth_date: originalProduct.birth_date,
              commission_percent: originalProduct.commission_percent,
              camera_url: originalProduct.camera_url,
              camera_username: originalProduct.camera_username,
              camera_password: originalProduct.camera_password,
            }, { transaction: productTransaction });

            try {
              const fakeOrderItem = {
                ...item.toJSON(),
                product_id: newProduct.id,
                id: item.id,
              };
              await ProductServiceManager.createService(fakeOrderItem, lockedOrder, productTransaction);
            } catch (serviceError) {
              console.error('Failed to create product services:', serviceError);
            }
          }
        }
      }
    }

    await productTransaction.commit();

    const itemsForCommission = orderItems.map((item) => ({
      product_id: item.product_id,
      processed_ginseng_product_id: item.processed_ginseng_product_id,
      quantity: item.quantity,
      unit_price: item.unit_price,
    }));

    try {
      const commResult = await CommissionService.distributeCommission(
        lockedOrder.user_id,
        lockedOrder.total_amount,
        {
          note: `Khuyến mãi từ đơn hàng #${lockedOrder.id}`,
          noteEn: `Promotion from order #${lockedOrder.id}`,
          orderId: lockedOrder.id,
          orderNo: lockedOrder.order_no,
          orderItems: itemsForCommission,
        }
      );
      if (!commResult?.success) {
        console.error(
          `❌ [Commission] KHÔNG chia được hoa hồng đơn #${lockedOrder.id} (${lockedOrder.order_no}): ${commResult?.message || commResult?.error || 'không rõ lý do'} — cần đối soát/bù tay`
        );
      } else if (commResult.skipped) {
        console.log(`⏭️ [Commission] Đơn #${lockedOrder.id} đã chia hoa hồng trước đó — bỏ qua`);
      } else if (!commResult.detail?.length) {
        console.warn(
          `⚠️ [Commission] Đơn #${lockedOrder.id} chia xong nhưng KHÔNG có người nhận (${commResult.note || 'không có tuyến trên hợp lệ'}) — kiểm tra người giới thiệu/cấp bậc nếu đơn này đáng lẽ có hoa hồng`
        );
      }
    } catch (commError) {
      console.error(`❌ [Commission] Lỗi chia hoa hồng đơn #${lockedOrder.id}:`, commError);
    }

    try {
      await RankService.checkAndUpdateRank(lockedOrder.user_id);
    } catch (rankError) {
      console.error('Rank update error:', rankError);
    }
    try {
      const promoResult = await BonusTreePromoService.applyBonusTreePromo(lockedOrder.id);
      if (promoResult?.applied) {
        console.log(`🎁 [KM] Đơn #${lockedOrder.id}: bậc ${promoResult.tierPercent}% → tặng ${promoResult.giftGranted} cây, hoàn ${promoResult.pointsRefunded}đ điểm`);
      } else if (
        promoResult?.reason &&
        !['promo_disabled', 'below_min_tier', 'no_tree_items', 'already_granted', 'point_payment_not_eligible', 'group_incomplete', 'promo_ended'].includes(promoResult.reason)
      ) {
        console.error(`⚠️ [KM] Không áp được khuyến mãi đơn #${lockedOrder.id}: ${promoResult.reason} ${promoResult.error || ''}`);
      }
    } catch (promoError) {
      console.error('❌ [KM] Lỗi khuyến mãi tặng cây:', promoError);
    }


    sendOrderStatusNotification(lockedOrder, user, 'paid').catch((err) => {
      console.error('Failed to send order paid notification:', err);
    });

    notifyAdminsAndProvidersOrderPaidSafely(lockedOrder);

    socketService.io?.to(`user_${lockedOrder.user_id}`)?.emit('order_status_updated', {
      success: true,
      order_id: lockedOrder.id,
      order_no: lockedOrder.order_no,
      status: 'paid',
      message: 'Đơn hàng của bạn đã thanh toán thành công trực tuyến.',
    });

    console.log(`✅ Fulfilled order #${lockedOrder.id} successfully.`);
    return true;
  } catch (error) {
    await productTransaction.rollback();
    console.error('Fulfillment transaction error:', error);
    throw error;
  }
}

export const sepayCallback = async (req, res) => {
  try {
    const { orderId, source } = req.query;
    const shouldReturnToApp = source === 'app';
    const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';

    if (!orderId) {
      return res.redirect(`${clientUrl}/orders?error=missing_order`);
    }

    const order = await Order.findByPk(orderId);
    if (!order) {
      return res.redirect(`${clientUrl}/orders?error=not_found`);
    }

    if (order.status === 'paid' || order.status === 'completed') {
      if (shouldReturnToApp) {
        return sendAppPaymentReturnPage(res, order.id, order.status);
      }
      return res.redirect(`${clientUrl}/orders/success/${order.id}`);
    }

    if (order.status !== 'pending') {
      if (shouldReturnToApp) {
        return sendAppPaymentReturnPage(res, order.id, order.status);
      }
      return res.redirect(`${clientUrl}/orders/${order.id}?error=invalid_status`);
    }

    let apiConfirmed = false;
    try {
      const resp = await sePayService.retrieveOrder(order.order_no);
      const v = parseSePayOrderConfirmation(resp, order.total_amount);
      if (v.paid) {
        apiConfirmed = true;
      } else {
        console.warn(`⚠️ SePay callback verify #${order.id}: status=${v.statusStr} paid=${v.paidAmount} expected=${order.total_amount}`);
      }
    } catch (apiError) {
      console.warn('SePay API verify error (non-critical):', apiError.message);
    }

    if (!apiConfirmed) {
      console.warn(`⚠️ SePay callback: API did not confirm order #${order.id}; waiting for verified webhook/admin confirmation.`);
      if (shouldReturnToApp) {
        return sendAppPaymentReturnPage(res, order.id, 'pending_verification');
      }
      return res.redirect(`${clientUrl}/orders/${order.id}?payment=pending_verification`);
    }
    await fullfillOrder(order);
    if (shouldReturnToApp) {
      return sendAppPaymentReturnPage(res, order.id, 'paid');
    }
    return res.redirect(`${clientUrl}/orders/success/${order.id}`);
  } catch (error) {
    console.error('SePay Callback Error:', error);
    return res.redirect(`${process.env.CLIENT_URL || 'http://localhost:5173'}/orders?error=callback_failed`);
  }
};

export const simulatePayment = async (req, res) => {
  try {
    if (process.env.ALLOW_TEST_PAYMENT !== 'true') {
      return res.status(403).json({ success: false, message: 'Bypass thanh toán bị tắt trên môi trường này' });
    }
    const { orderId, amount } = req.body;
    if (!orderId) {
      return res.status(400).json({ success: false, message: 'Missing orderId' });
    }

    const order = await Order.findByPk(orderId);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    if (order.status === 'paid' || order.status === 'completed') {
      return res.json({ success: true, message: 'Order already paid', data: { order_id: order.id, status: order.status } });
    }

    if (order.status !== 'pending') {
      return res.status(400).json({ success: false, message: `Order status is ${order.status}, cannot pay` });
    }

    const paidAmount = amount || order.total_amount;
    if (paidAmount < order.total_amount) {
      return res.status(400).json({ success: false, message: `Amount ${paidAmount} < order total ${order.total_amount}` });
    }

    await fullfillOrder(order);
    return res.json({
      success: true,
      message: 'Order marked as paid (simulated)',
      data: { order_id: order.id, status: 'paid' },
    });
  } catch (error) {
    console.error('Simulate payment error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

export const sepayWebhook = async (req, res) => {
  const rawBody = req.rawBody || JSON.stringify(req.body);
  const isValid = sePayService.verifyWebhook(req.headers, rawBody);

  if (!isValid) {
    console.warn('❌ SePay Webhook: Invalid signature');
    return res.status(400).json({ success: false, message: 'Invalid signature' });
  }

  const payload = req.body;
  console.log('✅ SePay Webhook received transaction payload:', payload);

  const transferType = payload.transferType;
  if (transferType !== 'in') {
    return res.json({ success: true, message: 'Ignored outgoing transaction' });
  }

  const transferContent = payload.content || '';
  const parsedCode = payload.code || '';
  
  let order = null;

  if (parsedCode) {
    order = await Order.findOne({ where: { order_no: parsedCode } });
  }

  if (!order && transferContent) {
    const orderNoMatch = transferContent.match(/ORD\d+/i);
    const orderIdMatch = transferContent.match(/ORDER:?(\d+)/i);

    if (orderNoMatch) {
      order = await Order.findOne({ where: { order_no: orderNoMatch[0].toUpperCase() } });
    } else if (orderIdMatch) {
      order = await Order.findByPk(orderIdMatch[1]);
    }
  }

  const payCode = (/^PAY/i.test(parsedCode) && parsedCode)
    || (transferContent.match(/PAY[0-9A-Z]+/i)?.[0]);
  if (!order && payCode) {
    const invoiceNo = await resolveOrderNoBySePayCode(payCode);
    if (invoiceNo) {
      order = await Order.findOne({ where: { order_no: invoiceNo } });
    }
  }

  if (!order && payCode) {
    order = await findUniquePendingQrOrderBySePayPayload(payload);
  }

  if (!order) {
    console.warn(`⚠️ SePay Webhook: No pending order matches transfer content "${transferContent}"`);
    await recordUnmatchedTransaction(payload, 'Webhook: không khớp được đơn từ nội dung/mã chuyển khoản');
    return res.status(200).json({ success: true, message: 'Transaction received, but no matching order found' });
  }

  if (order.status === 'paid' || order.status === 'completed') {
    return res.json({ success: true, message: 'Order was already processed' });
  }

  if (order.status !== 'pending') {
    return res.json({ success: true, message: `Order status is ${order.status}, skipped update` });
  }

  const transferAmount = Number(payload.transferAmount || 0);
  if (transferAmount < order.total_amount) {
    console.warn(`⚠️ SePay Webhook: Order #${order.id} total is ${order.total_amount} but received ${transferAmount}`);
    return res.json({ success: true, message: 'Amount insufficient, pending manual check' });
  }

  try {
    const freshOrder = await Order.findByPk(order.id);
    if (!freshOrder || freshOrder.status === 'paid' || freshOrder.status === 'completed') {
      return res.json({ success: true, message: 'Order was already processed' });
    }
    await fullfillOrder(freshOrder);
    return res.json({
      success: true,
      message: 'Order status marked as paid',
      data: { order_id: freshOrder.id, status: 'paid' },
    });
  } catch (error) {
    if (error?.parent?.message?.includes('Lock wait timeout')) {
      console.warn(`🔁 SePay Webhook lock timeout for order #${order.id}, will retry on next webhook`);
      return res.status(200).json({ success: true, message: 'Processing, will retry' });
    }
    console.error('SePay Webhook fulfillment error:', error);
    return res.status(500).json({ success: false, message: 'Fulfillment transaction failed' });
  }
};

export const sepayPaymentGatewayIpn = async (req, res) => {
  const payload = req.body || {};
  const orderPayload = payload.order || {};
  const transactionPayload = payload.transaction || {};
  const notificationType = payload.notification_type;
  const invoiceNumber = orderPayload.order_invoice_number;
  const orderStatus = orderPayload.order_status;
  const transactionStatus = transactionPayload.transaction_status;

  if (
    notificationType !== 'ORDER_PAID' ||
    orderStatus !== 'CAPTURED' ||
    transactionStatus !== 'APPROVED'
  ) {
    return res.json({ success: true, message: 'Ignored non-approved payment gateway notification' });
  }

  if (!invoiceNumber) {
    return res.status(400).json({ success: false, message: 'Missing order invoice number' });
  }

  const order = await Order.findOne({ where: { order_no: invoiceNumber } });
  if (!order) {
    console.warn(`⚠️ SePay PG IPN: No order matches invoice "${invoiceNumber}"`);
    return res.status(200).json({ success: true, message: 'IPN received, but no matching order found' });
  }

  if (order.status === 'paid' || order.status === 'completed') {
    return res.json({ success: true, message: 'Order was already processed' });
  }

  if (order.status !== 'pending') {
    return res.json({ success: true, message: `Order status is ${order.status}, skipped update` });
  }

  const paidAmount = Number(transactionPayload.transaction_amount || orderPayload.order_amount || 0);
  if (paidAmount < Number(order.total_amount || 0)) {
    console.warn(`⚠️ SePay PG IPN: Order #${order.id} total is ${order.total_amount} but received ${paidAmount}`);
    return res.json({ success: true, message: 'Amount insufficient, pending manual check' });
  }

  const trustedSource = isTrustedSepaySource(req);

  let apiConfirmed = false;
  try {
    const resp = await sePayService.retrieveOrder(order.order_no);
    const body = resp?.data;
    if (body && typeof body === 'object') {
      const v = parseSePayOrderConfirmation(resp, order.total_amount);
      if (v.paid) apiConfirmed = true;
      else console.warn(`⚠️ SePay PG IPN verify #${order.id}: status=${v.statusStr} paid=${v.paidAmount} expected=${order.total_amount}`);
    } else {
      console.warn(`ℹ️ SePay PG IPN: API verify không trả body dùng được cho #${order.id}`);
    }
  } catch (apiError) {
    console.warn('⚠️ SePay PG IPN: API verify error:', apiError.message);
  }

  if (!apiConfirmed && !trustedSource) {
    console.warn(`🚫 SePay PG IPN #${order.id}: API chưa xác nhận và nguồn KHÔNG tin cậy (${getRequestIps(req).join(', ')}). Từ chối fulfill.`);
    await recordUnmatchedTransaction(
      {
        id: transactionPayload.id ?? null,
        gateway: 'SEPAY_PG',
        code: invoiceNumber,
        content: `PG IPN order ${invoiceNumber}`,
        transferAmount: paidAmount,
        transferType: 'in',
      },
      'IPN PG: không xác thực được (API chưa xác nhận + nguồn không thuộc SePay)'
    );
    return res.status(200).json({ success: true, message: 'IPN received, awaiting verified confirmation' });
  }
  if (!apiConfirmed) {
    console.warn(`ℹ️ SePay PG IPN #${order.id}: API verify không kết luận; fulfill theo IPN từ nguồn SePay tin cậy.`);
  }

  try {
    const freshOrder = await Order.findByPk(order.id);
    if (!freshOrder || freshOrder.status === 'paid' || freshOrder.status === 'completed') {
      return res.json({ success: true, message: 'Order was already processed' });
    }
    await fullfillOrder(freshOrder);
    return res.json({
      success: true,
      message: 'Order status marked as paid',
      data: { order_id: freshOrder.id, status: 'paid' },
    });
  } catch (error) {
    if (error?.parent?.message?.includes('Lock wait timeout')) {
      console.warn(`🔁 SePay IPN lock timeout for order #${order.id}, will retry on next IPN`);
      return res.status(200).json({ success: true, message: 'Processing, will retry' });
    }
    console.error('SePay PG IPN fulfillment error:', error);
    return res.status(500).json({ success: false, message: 'Fulfillment transaction failed' });
  }
};

export const listUnmatchedTransactions = async (req, res) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
    const offset = (page - 1) * limit;
    const status = req.query.status;
    const search = (req.query.search || '').trim();

    const where = {};
    if (status && ['unmatched', 'matched', 'ignored'].includes(status)) {
      where.status = status;
    } else {
      where.status = 'unmatched';
    }
    if (search) {
      where[Op.or] = [
        { content: { [Op.like]: `%${search}%` } },
        { code: { [Op.like]: `%${search}%` } },
        { reference_code: { [Op.like]: `%${search}%` } },
      ];
    }

    const { rows, count } = await UnmatchedTransaction.findAndCountAll({
      where,
      order: [['transaction_date', 'DESC'], ['id', 'DESC']],
      limit,
      offset,
    });

    return res.json({
      success: true,
      data: rows,
      pagination: { page, limit, total: count, totalPages: Math.ceil(count / limit) },
    });
  } catch (error) {
    console.error('listUnmatchedTransactions error:', error);
    return res.status(500).json({ success: false, message: 'Không thể tải danh sách giao dịch chưa khớp' });
  }
};

export const suggestOrdersForUnmatched = async (req, res) => {
  try {
    const txn = await UnmatchedTransaction.findByPk(req.params.id);
    if (!txn) return res.status(404).json({ success: false, message: 'Không tìm thấy giao dịch' });

    const amount = Number(txn.transfer_amount || 0);
    const orders = await Order.findAll({
      where: {
        status: 'pending',
        total_amount: amount,
      },
      include: [{ model: User, attributes: ['id', 'full_name', 'phone', 'email'], required: false }],
      order: [['created_at', 'DESC']],
      limit: 20,
    });

    return res.json({ success: true, data: { transaction: txn, suggestions: orders } });
  } catch (error) {
    console.error('suggestOrdersForUnmatched error:', error);
    return res.status(500).json({ success: false, message: 'Không thể gợi ý đơn hàng' });
  }
};

export const assignUnmatchedTransaction = async (req, res) => {
  try {
    const { order_id } = req.body;
    if (!order_id) {
      return res.status(400).json({ success: false, message: 'Thiếu order_id' });
    }

    const txn = await UnmatchedTransaction.findByPk(req.params.id);
    if (!txn) return res.status(404).json({ success: false, message: 'Không tìm thấy giao dịch' });
    if (txn.status === 'matched') {
      return res.status(400).json({ success: false, message: 'Giao dịch này đã được gán đơn trước đó' });
    }

    const order = await Order.findByPk(order_id);
    if (!order) return res.status(404).json({ success: false, message: 'Không tìm thấy đơn hàng' });

    if (order.status === 'paid' || order.status === 'completed') {
      await txn.update({
        status: 'matched',
        matched_order_id: order.id,
        matched_by: req.user?.id || null,
        matched_at: new Date(),
      });
      return res.json({ success: true, message: 'Đơn đã thanh toán từ trước, đã liên kết giao dịch.', data: { order_id: order.id, status: order.status } });
    }

    if (order.status !== 'pending') {
      return res.status(400).json({ success: false, message: `Đơn đang ở trạng thái ${order.status}, không thể xác nhận thanh toán` });
    }

    const transferAmount = Number(txn.transfer_amount || 0);
    if (transferAmount < Number(order.total_amount || 0)) {
      return res.status(400).json({
        success: false,
        message: `Số tiền giao dịch (${transferAmount}) nhỏ hơn tổng đơn (${order.total_amount}). Vui lòng kiểm tra lại.`,
      });
    }

    await fullfillOrder(order);

    await txn.update({
      status: 'matched',
      matched_order_id: order.id,
      matched_by: req.user?.id || null,
      matched_at: new Date(),
    });

    return res.json({
      success: true,
      message: 'Đã gán giao dịch và xác nhận thanh toán đơn hàng.',
      data: { order_id: order.id, status: 'paid', transaction_id: txn.id },
    });
  } catch (error) {
    console.error('assignUnmatchedTransaction error:', error);
    return res.status(500).json({ success: false, message: 'Không thể gán giao dịch vào đơn hàng' });
  }
};

export const ignoreUnmatchedTransaction = async (req, res) => {
  try {
    const txn = await UnmatchedTransaction.findByPk(req.params.id);
    if (!txn) return res.status(404).json({ success: false, message: 'Không tìm thấy giao dịch' });
    if (txn.status === 'matched') {
      return res.status(400).json({ success: false, message: 'Giao dịch đã được gán đơn, không thể bỏ qua' });
    }
    await txn.update({
      status: 'ignored',
      matched_by: req.user?.id || null,
      matched_at: new Date(),
      note: req.body?.note || txn.note,
    });
    return res.json({ success: true, message: 'Đã đánh dấu bỏ qua giao dịch.' });
  } catch (error) {
    console.error('ignoreUnmatchedTransaction error:', error);
    return res.status(500).json({ success: false, message: 'Không thể bỏ qua giao dịch' });
  }
};
