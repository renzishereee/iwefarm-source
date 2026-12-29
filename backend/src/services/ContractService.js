import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import puppeteer from 'puppeteer-core';
import { Order, OrderItem, Product, User } from '../models/index.js';
import { docSo, docTien } from '../helpers/numberToWordsVi.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const TEMPLATE_PATH = path.join(__dirname, '../templates/contract-template.html');
const CHROMIUM = process.env.CHROMIUM_PATH || '/usr/bin/chromium';

const money = (v) => new Intl.NumberFormat('vi-VN').format(Math.round(Number(v) || 0));
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export const buildContractData = async (orderId) => {
  const order = await Order.findByPk(orderId, { raw: true });
  if (!order) throw new Error(`Order #${orderId} không tồn tại`);
  const items = await OrderItem.findAll({ where: { order_id: orderId }, raw: true });
  const buyer = order.user_id ? await User.findByPk(order.user_id, { raw: true }) : null;

  const sellerId = buyer?.referred_by || buyer?.parent_id || null;
  const seller = sellerId
    ? await User.findByPk(sellerId, { attributes: ['id', 'full_name', 'signature_image', 'agent_role'], raw: true })
    : null;
  const sellerSignatureBlock = (seller && seller.signature_image)
    ? `<p style="text-align:center;margin:6px 0 2px"><img src="${seller.signature_image}" style="max-height:90px;max-width:230px;object-fit:contain" alt="Chữ ký người bán" /></p>`
      + `<p style="text-align:center;margin:0"><b>${esc(seller.full_name || '')}</b></p>`
    : '';

  const prodIds = [...new Set(items.map((i) => i.product_id).filter(Boolean))];
  const products = prodIds.length ? await Product.findAll({ where: { id: prodIds }, attributes: ['id', 'code', 'name', 'age', 'birth_date'], raw: true }) : [];
  const pMap = Object.fromEntries(products.map((p) => [p.id, p]));

  const qty = items.reduce((s, i) => s + (Number(i.quantity) || 0), 0);
  const careTotal = items.reduce((s, i) => s + (Number(i.care_fee) || 0) * (Number(i.quantity) || 1), 0);
  const created = order.created_at ? new Date(order.created_at) : new Date();

  const rows = items.map((it, idx) => {
    const p = pMap[it.product_id] || {};
    const tuoi = p.age != null ? `${p.age} tuổi` : '';
    return `<tr>
      <td style="border:1px solid #999;padding:4px 6px;text-align:center">${idx + 1}</td>
      <td style="border:1px solid #999;padding:4px 6px">${esc(p.code || '-')}</td>
      <td style="border:1px solid #999;padding:4px 6px">${esc(p.name || 'Cây Sâm Ngọc Linh')}</td>
      <td style="border:1px solid #999;padding:4px 6px;text-align:center">${esc(tuoi)}</td>
      <td style="border:1px solid #999;padding:4px 6px;text-align:center">${Number(it.quantity) || 1}</td>
      <td style="border:1px solid #999;padding:4px 6px;text-align:right">${money(it.unit_price)}</td>
    </tr>`;
  }).join('');
  const plantTable = `
    <p style="font-weight:bold;margin:8px 0 4px">CHI TIẾT CÂY SÂM (mã định danh):</p>
    <table style="border-collapse:collapse;width:100%;font-size:13px">
      <thead><tr style="background:#f0f0f0">
        <th style="border:1px solid #999;padding:4px 6px">STT</th>
        <th style="border:1px solid #999;padding:4px 6px">Mã cây</th>
        <th style="border:1px solid #999;padding:4px 6px">Tên</th>
        <th style="border:1px solid #999;padding:4px 6px">Tuổi</th>
        <th style="border:1px solid #999;padding:4px 6px">SL</th>
        <th style="border:1px solid #999;padding:4px 6px">Đơn giá (₫)</th>
      </tr></thead>
      <tbody>${rows}</tbody>
    </table>`;

  return {
    order, buyer, qty,
    tokens: {
      b_company: '', b_company_addr: '', b_company_tax: '', b_company_rep: '', b_company_title: '', b_company_phone: '',
      b_name: esc(order.customer_name || buyer?.full_name || ''),
      b_name2: esc(order.customer_name || buyer?.full_name || ''),
      b_cccd: '',
      b_addr: esc(order.shipping_address || ''),
      b_phone: esc(order.customer_phone || buyer?.phone || ''),
      a_phone: esc(process.env.CONTRACT_HOTLINE || ''),
      day: created.getDate(),
      month: created.getMonth() + 1,
      qty: qty,
      qty_words: docSo(qty),
      appendix_no: '01',
      total: money(order.total_amount),
      total_words: docTien(order.total_amount),
      care_total: money(careTotal),
      care_total_words: docTien(careTotal),
      plant_table: plantTable,
      seller_signature_block: sellerSignatureBlock,
    },
  };
};

const fillTemplate = (html, tokens) => {
  let out = html;
  for (const [k, v] of Object.entries(tokens)) {
    out = out.replace(new RegExp(`\\{\\{${k}\\}\\}`, 'g'), v == null ? '' : String(v));
  }
  return out;
};

let _browser = null;
const getBrowser = async () => {
  if (_browser && _browser.connected) return _browser;
  _browser = await puppeteer.launch({
    executablePath: CHROMIUM,
    headless: 'new',
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu'],
  });
  return _browser;
};

export const renderContractPdf = async (html) => {
  const browser = await getBrowser();
  const page = await browser.newPage();
  try {
    await page.setContent(html, { waitUntil: 'load', timeout: 30000 });
    return await page.pdf({ format: 'A4', printBackground: true, margin: { top: '18mm', bottom: '18mm', left: '15mm', right: '15mm' } });
  } finally {
    await page.close();
  }
};

export const generateContractPdf = async (orderId) => {
  const tpl = fs.readFileSync(TEMPLATE_PATH, 'utf-8');
  const data = await buildContractData(orderId);
  const html = fillTemplate(tpl, data.tokens);
  const buffer = await renderContractPdf(html);
  const orderNo = data.order.order_no || `DH${orderId}`;
  return {
    buffer,
    filename: `hop-dong-${orderNo}.pdf`,
    email: data.order.customer_email || data.buyer?.email || null,
    name: data.tokens.b_name || 'Quý khách',
    orderNo,
  };
};
