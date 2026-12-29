import { Op } from 'sequelize';
import {
  Setting, OrderItem, Product, ProcessedGinsengProduct, User, PaymentMethod,
} from '../models/index.js';

const readSetting = async (key) => {
  const row = await Setting.findOne({ where: { key } });
  return row?.value ? String(row.value).trim() : '';
};

const fmt = (n) => new Intl.NumberFormat('vi-VN').format(Math.round(Number(n) || 0));
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const fmtVnTime = (value) => {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  const p = (n) => String(n).padStart(2, '0');
  return `${p(d.getUTCHours())}:${p(d.getUTCMinutes())} ${p(d.getUTCDate())}/${p(d.getUTCMonth() + 1)}/${d.getUTCFullYear()}`;
};

const sendTelegram = async (token, chatId, text) => {
  const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: chatId, text, parse_mode: 'HTML', disable_web_page_preview: true }),
  });
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`Telegram ${res.status}: ${body.slice(0, 120)}`);
  }
};

export const alertNewOrder = async (order, user = null) => {
  try {
    const token = await readSetting('telegram_bot_token');
    const chatIdsRaw = await readSetting('telegram_order_chat_ids');
    if (!token || !chatIdsRaw) return;

    const items = await OrderItem.findAll({
      where: { order_id: order.id },
      attributes: ['product_id', 'processed_ginseng_product_id', 'branch_processed_product_id',
        'quantity', 'unit_price', 'total_price'],
    });
    if (!items.length) return;

    const treeItems = items.filter((i) => i.product_id && !i.processed_ginseng_product_id && !i.branch_processed_product_id);
    const processedItems = items.filter((i) => i.processed_ginseng_product_id || i.branch_processed_product_id);

    const treeLines = [];
    if (treeItems.length) {
      const prods = await Product.findAll({
        where: { id: { [Op.in]: [...new Set(treeItems.map((i) => i.product_id))] } },
        attributes: ['id', 'name', 'age'],
      });
      const info = Object.fromEntries(prods.map((p) => [p.id, p]));
      const groups = {};
      for (const i of treeItems) {
        const p = info[i.product_id];
        const key = `${p?.name || `Cây #${i.product_id}`}|${p?.age ?? '?'}`;
        groups[key] = groups[key] || { qty: 0, money: 0 };
        groups[key].qty += Number(i.quantity) || 1;
        groups[key].money += Number(i.total_price ?? i.unit_price * (i.quantity || 1)) || 0;
      }
      for (const [key, g] of Object.entries(groups)) {
        const [name, age] = key.split('|');
        treeLines.push(`🌱 ${esc(name)} — ${age} tuổi ×${g.qty} — ${fmt(g.money)}đ`);
      }
    }

    const processedLines = [];
    if (processedItems.length) {
      const pgIds = [...new Set(processedItems.map((i) => i.processed_ginseng_product_id).filter(Boolean))];
      const names = {};
      if (pgIds.length) {
        const pgs = await ProcessedGinsengProduct.findAll({ where: { id: { [Op.in]: pgIds } }, attributes: ['id', 'name'] });
        pgs.forEach((p) => { names[p.id] = p.name; });
      }
      for (const i of processedItems) {
        const ten = names[i.processed_ginseng_product_id] || `SP chi nhánh #${i.branch_processed_product_id}`;
        processedLines.push(`🧴 ${esc(ten)} ×${i.quantity} — ${fmt(i.total_price ?? i.unit_price * i.quantity)}đ`);
      }
    }

    const header = treeLines.length && processedLines.length
      ? '🧺 <b>ĐƠN HỖN HỢP MỚI (cây + sản phẩm)</b>'
      : processedLines.length
        ? '🧴 <b>ĐƠN SẢN PHẨM CHẾ BIẾN MỚI</b>'
        : '🌱 <b>ĐƠN MUA CÂY MỚI</b>';

    let buyer = user;
    if ((!buyer || !buyer.email || !buyer.phone) && order.user_id) {
      const dbUser = await User.findByPk(order.user_id, { attributes: ['id', 'full_name', 'phone', 'email'] });
      buyer = buyer || dbUser;
      if (buyer && dbUser) {
        buyer = { full_name: buyer.full_name || dbUser.full_name, phone: buyer.phone || dbUser.phone, email: buyer.email || dbUser.email };
      }
    }
    const ten = order.customer_name || buyer?.full_name || `Khách #${order.user_id}`;
    const sdt = order.customer_phone || buyer?.phone;
    const email = order.customer_email || buyer?.email;

    let payName = '';
    try {
      if (order.payment_method_id) {
        const pm = await PaymentMethod.findByPk(order.payment_method_id, { attributes: ['name'] });
        payName = pm?.name || '';
      }
    } catch (_) {  }

    const trangThai = { pending: 'Chờ xử lý', paid: 'ĐÃ THANH TOÁN', processing: 'Đang xử lý', completed: 'Hoàn thành' }[order.status] || order.status;

    const MAX_LINES = 12;
    const allLines = [...treeLines, ...processedLines];
    const shown = allLines.slice(0, MAX_LINES);
    if (allLines.length > MAX_LINES) shown.push(`… và ${allLines.length - MAX_LINES} dòng hàng khác`);

    const text = [
      header,
      `Mã đơn: <code>${esc(order.order_no || order.id)}</code>`,
      `🕐 Đặt lúc: ${fmtVnTime(order.created_at)}`,
      `👤 ${esc(ten)}`,
      `${sdt ? `📞 ${esc(sdt)}` : '📞 (chưa có SĐT)'}   ${email ? `✉️ ${esc(email)}` : '✉️ (chưa có email)'}`,
      '───────────────',
      ...shown,
      '───────────────',
      `💰 Tổng đơn: <b>${fmt(order.total_amount)}đ</b>`,
      payName ? `💳 Thanh toán: ${esc(payName)}` : null,
      `📌 Trạng thái: ${trangThai}`,
      `🔗 https://iwefarm.com.vn/dashboard/orders`,
    ].filter(Boolean).join('\n');

    for (const chatId of chatIdsRaw.split(',').map((s) => s.trim()).filter(Boolean)) {
      try {
        await sendTelegram(token, chatId, text);
      } catch (e) {
        console.error(`[telegram] gửi chat ${chatId} lỗi:`, e.message);
      }
    }
  } catch (e) {
    console.error('[telegram] alertNewOrder lỗi:', e.message);
  }
};

export const alertProcessedOrder = alertNewOrder;

export default { alertNewOrder, alertProcessedOrder };
