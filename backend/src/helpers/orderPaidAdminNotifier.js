import { Op } from 'sequelize';
import {
  OrderItem,
  Product,
  ProcessedGinsengProduct,
  User,
  PaymentMethod,
} from '../models/index.js';
import { NotificationService } from '../services/NotificationService.js';
import { sendAndPersistToUser } from './notificationHelper.js';

const formatCurrency = (amount) =>
  new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
  }).format(Number(amount) || 0);

async function notifyAdminsAndProvidersOrderPaid(order) {
  const items = await OrderItem.findAll({
    where: { order_id: order.id },
    include: [
      { model: Product, attributes: ['id', 'code', 'name', 'user_id'] },
      { model: ProcessedGinsengProduct, attributes: ['id', 'name', 'user_id'] },
    ],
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

  const buyer = await User.findByPk(order.user_id, {
    attributes: ['id', 'full_name', 'email', 'phone'],
  });

  let paymentMethodText = null;
  if (order.payment_method_id) {
    const pm = await PaymentMethod.findByPk(order.payment_method_id, { attributes: ['name'] });
    paymentMethodText = pm?.name || null;
  }

  const payload = {
    orderId: order.id,
    orderNo: order.order_no,
    totalAmount: formatCurrency(order.total_amount),
    customerId: buyer?.id || order.user_id,
    customerName: order.customer_name || buyer?.full_name,
    customerPhone: order.customer_phone || buyer?.phone,
    customerEmail: order.customer_email || buyer?.email,
    paymentMethodText,
    itemSummary,
  };

  const template = NotificationService.createNotificationTemplate('ORDER_PAID_ADMIN', payload);
  if (!template) return;

  const ownerIds = new Set();
  const treeProductIds = [
    ...new Set(items.map((i) => i.source_product_id || i.product_id).filter(Boolean)),
  ];
  if (treeProductIds.length) {
    const products = await Product.findAll({
      where: { id: { [Op.in]: treeProductIds } },
      attributes: ['id', 'user_id'],
    });
    products.forEach((p) => p.user_id && ownerIds.add(Number(p.user_id)));
  }
  items.forEach((i) => {
    const owner = i.ProcessedGinsengProduct?.user_id;
    if (owner) ownerIds.add(Number(owner));
  });

  const recipients = await User.findAll({
    where: {
      [Op.or]: [
        { role: 'admin' },
        ...(ownerIds.size ? [{ role: 'provider', id: { [Op.in]: [...ownerIds] } }] : []),
      ],
    },
    attributes: ['id'],
  });

  const recipientIds = [...new Set(recipients.map((u) => u.id))]
    .filter((id) => Number(id) !== Number(order.user_id));
  if (!recipientIds.length) return;

  await Promise.all(recipientIds.map((id) => sendAndPersistToUser(id, template)));
}

export const notifyAdminsAndProvidersOrderPaidSafely = (order) => {
  notifyAdminsAndProvidersOrderPaid(order).catch((err) => {
    console.error(`Failed to notify admins/providers about paid order #${order?.id}:`, err);
  });
};
