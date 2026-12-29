import schedule from 'node-schedule';
import TradingMatchEngine from '../services/TradingMatchEngine.js';

export const startTradingMatchScheduler = (cronExpr = '*/1 * * * *') => {
    const job = schedule.scheduleJob(cronExpr, async () => {
        try {
            const r = await TradingMatchEngine.matchAll();
            if (r?.matched > 0) console.log(`[tradingMatch] Đã khớp ${r.matched} lệnh.`);
        } catch (e) {
            console.error('[tradingMatch] Lỗi khi chạy scheduler:', e.message);
        }
    });
    console.log(`[tradingMatch] Scheduler started (cron: ${cronExpr}).`);
    return job;
};

export default startTradingMatchScheduler;
