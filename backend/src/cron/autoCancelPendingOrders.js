import schedule from 'node-schedule';
import cancelPendingOrders from './cancelPendingOrders.js';

schedule.scheduleJob('*/5 * * * *', async () => {
  console.log('Running cronjob: cancelPendingOrders');
  await cancelPendingOrders();
});

console.log('Auto cronjob started: cancelPendingOrders every 5 minutes');
