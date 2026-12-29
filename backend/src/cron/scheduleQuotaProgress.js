import schedule from 'node-schedule';
import { checkQuotaProgressAndNotify } from '../services/QuotaService.js';

export const startQuotaProgressScheduler = (cronExpr = '0 8 * * *') => {
  schedule.scheduleJob(cronExpr, async () => {
    try {
      await checkQuotaProgressAndNotify();
    } catch (e) {
      console.error('[quota] scheduler error:', e.message);
    }
  });
  console.log(`[quotaProgress] Scheduler started (cron: ${cronExpr}).`);
};
