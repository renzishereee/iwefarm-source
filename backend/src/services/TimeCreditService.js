import { TimeCreditTransaction, TimeWallet } from '../models/index.js';

export const getOrCreateTimeWallet = async (userId, transaction = null) => {
  const options = transaction ? { transaction } : {};
  const [wallet] = await TimeWallet.findOrCreate({
    where: { user_id: userId },
    defaults: { user_id: userId, balance_minutes: 0 },
    ...options,
  });
  return wallet;
};

export const changeTimeBalance = async ({
  userId,
  amountMinutes,
  type,
  idempotencyKey,
  sourceType = null,
  sourceId = null,
  note = null,
  transaction,
}) => {
  if (!transaction) throw new Error('changeTimeBalance requires a transaction');
  if (!Number.isInteger(amountMinutes) || amountMinutes === 0) {
    throw new Error('amountMinutes must be a non-zero integer');
  }

  const existing = await TimeCreditTransaction.findOne({
    where: { idempotency_key: idempotencyKey },
    transaction,
    lock: transaction.LOCK.UPDATE,
  });
  if (existing) return { transaction: existing, idempotent: true };

  await getOrCreateTimeWallet(userId, transaction);
  const wallet = await TimeWallet.findByPk(userId, {
    transaction,
    lock: transaction.LOCK.UPDATE,
  });
  const nextBalance = Number(wallet.balance_minutes) + amountMinutes;
  if (nextBalance < 0) {
    const error = new Error('INSUFFICIENT_TIME_CREDIT');
    error.code = 'INSUFFICIENT_TIME_CREDIT';
    throw error;
  }

  await wallet.update({ balance_minutes: nextBalance }, { transaction });
  const creditTransaction = await TimeCreditTransaction.create({
    user_id: userId,
    amount_minutes: amountMinutes,
    balance_after: nextBalance,
    type,
    source_type: sourceType,
    source_id: sourceId,
    idempotency_key: idempotencyKey,
    note,
  }, { transaction });

  return { transaction: creditTransaction, wallet, idempotent: false };
};
