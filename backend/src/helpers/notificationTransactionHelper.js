import { NotificationService } from '../services/NotificationService.js';
import { sendAndPersistToUser } from '../helpers/notificationHelper.js';

export async function sendTransactionNotification(userId, transaction, data, isReceiver = false) {
    if (isReceiver) {
        const template = NotificationService.createNotificationTemplate('TRANSFER_TRANSACTION_RECEIVED', {
            amount: transaction.amount,
            fromUserName: data.fromUserFullName,
            productName: data.productName,
            fromUserId: data.fromUserId,
            transactionId: transaction.id
        });
        await sendAndPersistToUser(userId, template);
        return;
    }
    const template = NotificationService.createNotificationTemplate('TRANSFER_TRANSACTION_SENT', {
        amount: transaction.amount,
        toUserName: data.toUserFullName,
        productName: data.productName,
        toUserId: data.toUserId,
        transactionId: transaction.id
    });

    await sendAndPersistToUser(userId, template);
    return;
}

