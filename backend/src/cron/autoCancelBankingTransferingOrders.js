import { BuyOrder, Product, SellOrder, Trading } from '../models/index.js';
import { Op } from 'sequelize';
import { sequelize } from '../config/database.js';
import schedule from 'node-schedule';
import { getPaymentWindowMinutes } from '../helpers/tradingWindows.js';
import { nowVn } from '../helpers/vnTime.js';

const releaseBuyOrderSlot = async (buyOrderId) => {
    const buyOrder = await BuyOrder.findByPk(buyOrderId);
    if (!buyOrder || buyOrder.status === 'cancelled' || buyOrder.status === 'completed') return;

    const quantity = Number(buyOrder.quantity || 0);
    const restoredRemaining = Math.min(quantity, Number(buyOrder.remaining_quantity || 0) + 1);
    const status = restoredRemaining >= quantity ? 'active' : 'partially_matched';

    await buyOrder.update({
        remaining_quantity: restoredRemaining,
        status,
        updated_at: new Date(),
    });
};

export const autoCancelBankingTransferingOrders = async () => {
    const paymentWindow = await getPaymentWindowMinutes();
    const expiredOrders = await SellOrder.findAll({
        where: { status: 'banking_transfering' },
        include: [{ model: Trading, required: false }],
        attributes: {
            include: [[sequelize.literal('TIMESTAMPDIFF(MINUTE, `SellOrder`.`updated_at`, NOW())'), 'mins_elapsed']],
        },
    });

    if (!expiredOrders || expiredOrders.length === 0) {
        return 0;
    }

    let cancelledCount = 0;
    for (const order of expiredOrders) {
        try {
            const activeTradings = (order.Tradings || []).filter((tr) => tr.status === 'trading');
            const isAutoMatched = activeTradings.some((tr) => tr.matched_at != null);
            const minsElapsed = Number(order.get('mins_elapsed'));
            const now = Date.now();
            const allOverdue = activeTradings.length > 0 && activeTradings.every((tr) => (
                tr.payment_deadline
                    ? new Date(tr.payment_deadline).getTime() < now
                    : minsElapsed >= (isAutoMatched ? paymentWindow : 15)
            ));
            const noTradingOverdue = activeTradings.length === 0 && minsElapsed >= paymentWindow;
            if (!allOverdue && !noTradingOverdue) continue;

            let hadBuyOrderTrading = false;
            for (const tr of activeTradings) {
                if (tr.buy_order_id) {
                    hadBuyOrderTrading = true;
                    await releaseBuyOrderSlot(tr.buy_order_id);
                }
                tr.status = 'cancelled';
                tr.cancelled_at = nowVn();
                tr.cancel_reason = 'Quá hạn chuyển khoản';
                await tr.save();
                cancelledCount++;
                console.log(`[autoCancelBankingTransferingOrders] Đã hủy trading #${tr.id} của SellOrder #${order.id} do quá hạn chuyển khoản.`);
            }

            if (isAutoMatched) {
                order.remaining_quantity = order.quantity;
                order.status = 'active';
                order.updated_at = new Date();
                await order.save();
            } else if (hadBuyOrderTrading) {
                order.status = 'cancelled';
                if (order.product_id) {
                    await Product.update(
                        { is_locked: false, updated_at: new Date() },
                        { where: { id: order.product_id } }
                    );
                }
                await order.save();
            } else {
                order.status = 'active';
                await order.save();
            }
        } catch (e) {
            console.error(`[autoCancelBankingTransferingOrders] Lỗi khi hủy lệnh mua của SellOrder #${order.id}:`, e);
        }
    }

    return cancelledCount;
};

export const startAutoCancelBankingTransferingOrdersScheduler = (cronExpr = '*/1 * * * *') => {
    const job = schedule.scheduleJob(cronExpr, async () => {
        try {
            const cancelled = await autoCancelBankingTransferingOrders();
            if (cancelled > 0) {
                console.log(`[autoCancelBankingTransferingOrders] Đã hủy tổng cộng ${cancelled} lệnh.`);
            }
        } catch (e) {
            console.error('[autoCancelBankingTransferingOrders] Lỗi khi chạy scheduler:', e);
        }
    });

    console.log(`[autoCancelBankingTransferingOrders] Scheduler started (cron: ${cronExpr}).`);
    return job;
};

const isExecutedDirectly = typeof process !== 'undefined' && process.argv && process.argv[1] && process.argv[1].endsWith('autoCancelBankingTransferingOrders.js');
if (isExecutedDirectly) {
    startAutoCancelBankingTransferingOrdersScheduler();
}
