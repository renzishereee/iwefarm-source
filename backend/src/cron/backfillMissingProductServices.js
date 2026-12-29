import { OrderItem } from '../models/OrderItem.js';
import { Order } from '../models/Order.js';
import { sequelize } from '../config/database.js';
import ProductServiceManager from '../services/ProductServiceManager.js';

async function backfillMissingProductServices() {
  const [rows] = await sequelize.query(`
    SELECT DISTINCT oi.id AS order_item_id, oi.order_id
    FROM order_items oi
    JOIN orders o ON o.id = oi.order_id AND o.status IN ('paid','completed')
    JOIN products p ON p.id = oi.product_id
    LEFT JOIN product_fee_options fo_c ON fo_c.id = oi.care_fee_option_id
    LEFT JOIN product_fee_options fo_i ON fo_i.id = oi.insurance_fee_option_id
    WHERE
      ( fo_c.id IS NOT NULL AND fo_c.is_active = 1 AND fo_c.fee_type = 'care' AND fo_c.age = p.age
        AND NOT EXISTS (SELECT 1 FROM product_services ps WHERE ps.order_item_id = oi.id AND ps.service_type = 'care') )
      OR
      ( fo_i.id IS NOT NULL AND fo_i.is_active = 1 AND fo_i.fee_type = 'insurance' AND fo_i.age = p.age
        AND NOT EXISTS (SELECT 1 FROM product_services ps WHERE ps.order_item_id = oi.id AND ps.service_type = 'insurance') )
    LIMIT 200
  `);

  if (!rows.length) return 0;

  let processed = 0;
  for (const row of rows) {
    try {
      const orderItem = await OrderItem.findByPk(row.order_item_id);
      const order = await Order.findByPk(row.order_id);
      if (!orderItem || !order) continue;
      await ProductServiceManager.createService(orderItem, order);
      processed += 1;
    } catch (e) {
      console.error(`backfillMissingProductServices: order_item ${row.order_item_id} lỗi:`, e.message);
    }
  }

  console.log(`✅ backfillMissingProductServices: đã bù dịch vụ cho ${processed}/${rows.length} order item thiếu service.`);
  return processed;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  backfillMissingProductServices()
    .then((n) => { console.log('done:', n); process.exit(0); })
    .catch((e) => { console.error(e); process.exit(1); });
}

export default backfillMissingProductServices;
