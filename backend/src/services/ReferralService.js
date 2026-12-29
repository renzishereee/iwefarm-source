import { sequelize } from '../config/database.js';
import { Referral, ReferralReward, User } from '../models/index.js';
import { changeTimeBalance } from './TimeCreditService.js';
import { sendNotification } from '../helpers/notificationOtherHelper.js';

export const ReferralService = {
  async createReferral(referrerId, referredId, transaction = null) {
    const opts = transaction ? { transaction } : {};
    await Referral.create({ referrer_id: referrerId, referred_id: referredId, level: 1 }, opts);
    const upperRefs = await Referral.findAll({ where: { referred_id: referrerId }, ...opts });
    for (const upper of upperRefs) {
      await Referral.create({
        referrer_id: upper.referrer_id,
        referred_id: referredId,
        level: upper.level + 1
      }, opts);
    }
    return { success: true };
  },

  async grantSignupTimeReward(referrerId, referredId, transaction = null) {
    const run = async (t) => {
      if (!referrerId || !referredId || Number(referrerId) === Number(referredId)) {
        return { granted: false, reason: 'invalid_referral' };
      }
      const existing = await ReferralReward.findOne({
        where: { referred_id: referredId },
        transaction: t,
        lock: t.LOCK.UPDATE,
      });
      if (existing) return { granted: false, reason: 'already_rewarded', reward: existing };

      let reward;
      try {
        reward = await ReferralReward.create({
          referrer_id: referrerId,
          referred_id: referredId,
          minutes_each: 60,
          status: 'granted',
        }, { transaction: t });
      } catch (error) {
        if (error.name !== 'SequelizeUniqueConstraintError') throw error;
        const concurrentReward = await ReferralReward.findOne({
          where: { referred_id: referredId },
          transaction: t,
        });
        if (!concurrentReward) throw error;
        return { granted: false, reason: 'already_rewarded', reward: concurrentReward };
      }

      await changeTimeBalance({
        userId: referrerId,
        amountMinutes: 60,
        type: 'referral_earned',
        idempotencyKey: `referral:${referredId}:referrer`,
        sourceType: 'referral_reward',
        sourceId: reward.id,
        note: 'Tặng 1 giờ khi giới thiệu người dùng mới',
        transaction: t,
      });
      await changeTimeBalance({
        userId: referredId,
        amountMinutes: 60,
        type: 'referral_earned',
        idempotencyKey: `referral:${referredId}:referred`,
        sourceType: 'referral_reward',
        sourceId: reward.id,
        note: 'Tặng 1 giờ khi đăng ký bằng mã giới thiệu',
        transaction: t,
      });
      return { granted: true, reward };
    };

    return transaction ? run(transaction) : sequelize.transaction(run);
  },

  async notifySignupTimeReward(referrerId, referredId) {
    const data = {
      type: 'REFERRAL_BONUS',
      subtype: 'REFERRAL_TIME_REWARD',
      minutes: 60,
      action_url: 'iwefarm://bookings',
    };
    await Promise.all([
      sendNotification({
        title: '🎁 Bạn được tặng 1 giờ',
        body: 'Bạn vừa nhận 60 phút sử dụng nhờ giới thiệu thành công.',
        type: 'REFERRAL_BONUS',
        data,
      }, referrerId),
      sendNotification({
        title: '🎁 Bạn được tặng 1 giờ',
        body: 'Bạn vừa nhận 60 phút sử dụng khi đăng ký bằng mã giới thiệu.',
        type: 'REFERRAL_BONUS',
        data,
      }, referredId),
    ]);
  },

  async getSubtreeIdsTopDown(rootId, transaction = null) {
    const opts = transaction ? { transaction } : {};
    const root = Number(rootId);
    const order = [root];
    const queue = [root];
    const seen = new Set([root]);
    while (queue.length) {
      const cur = queue.shift();
      const children = await User.findAll({
        where: { referred_by: cur },
        attributes: ['id'],
        ...opts,
      });
      for (const c of children) {
        const cid = Number(c.id);
        if (seen.has(cid)) continue;
        seen.add(cid);
        order.push(cid);
        queue.push(cid);
      }
    }
    return order;
  },

  async isInDownline(ancestorId, nodeId, transaction = null) {
    const ids = await this.getSubtreeIdsTopDown(ancestorId, transaction);
    return ids.includes(Number(nodeId));
  },

  async rebuildSubtree(rootId, transaction = null) {
    const opts = transaction ? { transaction } : {};
    const ids = await this.getSubtreeIdsTopDown(rootId, transaction);
    for (const id of ids) {
      await Referral.destroy({ where: { referred_id: id }, ...opts });
      const u = await User.findByPk(id, { attributes: ['id', 'referred_by'], ...opts });
      if (u && u.referred_by) {
        await this.createReferral(u.referred_by, id, transaction);
      }
    }
    return { success: true };
  }
};
