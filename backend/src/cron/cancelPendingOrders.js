import { Order } from '../models/Order.js';
import { sequelize } from '../config/database.js';
import { releaseOrderProductReservations } from '../services/ProductInventoryService.js';
import { FirstVerifiedFreeTreeCampaignService } from '../services/FirstVerifiedFreeTreeCampaignService.js';

const pad2 = (value) => String(value).padStart(2, '0');
const toSqlDateTime = (date) => (
  `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())} ` +
  `${pad2(date.getHours())}:${pad2(date.getMinutes())}:${pad2(date.getSeconds())}`
);

async function cancelPendingOrders() {
  const now = new Date();
  const vnNow = new Date(now.toLocaleString('en-US', { timeZone: 'Asia/Ho_Chi_Minh' }));
  const startOfTodayVn = new Date(vnNow);
  startOfTodayVn.setHours(0, 0, 0, 0);
  const threshold = toSqlDateTime(startOfTodayVn);

  const [dueOrders] = await sequelize.query(
    `SELECT id FROM orders WHERE status = 'pending' AND created_at < :threshold`,
    { replacements: { threshold } }
  );
  if (!dueOrders.length) return;

  const orders = await Order.findAll({
    where: { id: dueOrders.map((order) => order.id) },
  });


  for (const order of orders) {
    try {
      await releaseOrderProductReservations(order.id);
      await FirstVerifiedFreeTreeCampaignService.cancelOrderReservation(order.id);
      await order.update({ status: 'cancelled' });
      console.log(`Order ${order.id} cancelled due to timeout and stock restored.`);
    } catch (e) {
      console.error(`[cancelPendingOrders] Bỏ qua đơn #${order.id} do lỗi, sẽ thử lại lần sau:`, e?.message || e);
    }
  }
}


if (import.meta.url === `file://${process.argv[1]}`) {
  cancelPendingOrders().then(() => {
    console.log('Cronjob finished.');
    process.exit(0);
  });
}

export default cancelPendingOrders;
