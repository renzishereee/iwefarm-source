import { BuyOrder, SellOrder, Trading, Product } from '../models/index.js';
import { Op } from 'sequelize';
import schedule from 'node-schedule';

export const autoCancelExpiredBuyOrders = async () => {
    const now = new Date();

    const activeTradings = await Trading.findAll({
        where: { status: 'trading' },
        include: [
            {
                model: BuyOrder,
                required: true,
                where: { status: { [Op.notIn]: ['cancelled', 'completed'] } }
            },
            { model: SellOrder, required: false }
        ]
    });

    if (!activeTradings || activeTradings.length === 0) return 0;

    let cancelledCount = 0;

    for (const trading of activeTradings) {
        try {
            const buyOrder = trading.BuyOrder;
            const tradingTimeMinutes = Number(buyOrder?.trading_time || 30);
            const startedAt = trading.transfer_date ? new Date(trading.transfer_date) : null;

            if (!startedAt) continue;

            const elapsedMinutes = (now.getTime() - startedAt.getTime()) / (1000 * 60);
            if (elapsedMinutes < tradingTimeMinutes) continue;

            trading.status = 'cancelled';
            await trading.save();
            cancelledCount++;
            console.log(`[autoCancelExpiredBuyOrders] Đã hủy Trading #${trading.id} (BuyOrder #${buyOrder.id}, quá ${Math.floor(elapsedMinutes)} phút).`);

            const quantity = Number(buyOrder.quantity || 0);
            const restored = Math.min(quantity, Number(buyOrder.remaining_quantity || 0) + 1);
            const buyOrderStatus = restored >= quantity ? 'active' : 'partially_matched';
            await buyOrder.update({
                remaining_quantity: restored,
                status: buyOrderStatus,
                updated_at: new Date()
            });

            const sellOrder = trading.SellOrder;
            if (sellOrder && sellOrder.status === 'banking_transfering') {
                sellOrder.status = 'active';
                await sellOrder.save();
                if (sellOrder.product_id) {
                    await Product.update(
                        { is_locked: false, updated_at: new Date() },
                        { where: { id: sellOrder.product_id } }
                    );
                }
                console.log(`[autoCancelExpiredBuyOrders] Đã khôi phục SellOrder #${sellOrder.id} về active.`);
            }
        } catch (e) {
            console.error(`[autoCancelExpiredBuyOrders] Lỗi khi hủy Trading #${trading.id}:`, e);
        }
    }

    return cancelledCount;
};

export const startAutoCancelExpiredBuyOrdersScheduler = (cronExpr = '*/1 * * * *') => {
    const job = schedule.scheduleJob(cronExpr, async () => {
        try {
            const cancelled = await autoCancelExpiredBuyOrders();
            if (cancelled > 0) {
                console.log(`[autoCancelExpiredBuyOrders] Đã hủy tổng cộng ${cancelled} Trading quá hạn.`);
            }
        } catch (e) {
            console.error('[autoCancelExpiredBuyOrders] Lỗi khi chạy scheduler:', e);
        }
    });

    console.log(`[autoCancelExpiredBuyOrders] Scheduler started (cron: ${cronExpr}).`);
    return job;
};
