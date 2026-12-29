import schedule from 'node-schedule';
import backfillMissingProductServices from './backfillMissingProductServices.js';

schedule.scheduleJob('*/15 * * * *', async () => {
  try {
    await backfillMissingProductServices();
  } catch (e) {
    console.error('backfillMissingProductServices cron error:', e.message);
  }
});

console.log('Auto cronjob started: backfillMissingProductServices every 15 minutes');
