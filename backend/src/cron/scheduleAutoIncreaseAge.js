import schedule from 'node-schedule';
import autoIncreaseAge from './autoIncreaseAge.js';

schedule.scheduleJob('0 0 * * *', async () => {
  console.log('Running cronjob: autoIncreaseAge at midnight');
  await autoIncreaseAge();
});

console.log('Auto cronjob started: autoIncreaseAge every day at 00:00');
