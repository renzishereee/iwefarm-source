import schedule from 'node-schedule';
import { expireOverdueSellOrders } from '../controllers/sellOrderV22.controller.js';

export const startExpireSellListingsScheduler = () => {
  schedule.scheduleJob('*/5 * * * *', async () => {
    try {
      const count = await expireOverdueSellOrders();
      if (count > 0) {
        console.log(`[expireSellListings] Đã gỡ ${count} tin bán quá hạn.`);
      }
    } catch (e) {
      console.error('[expireSellListings] lỗi:', e.message);
    }
  });
  console.log('[expireSellListings] Scheduler started (cron: */5 * * * *).');
};

export default startExpireSellListingsScheduler;
