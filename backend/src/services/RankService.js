import { User, Rank, RankCondition, Referral, UserSales } from '../models/index.js';


async function getMaxRankLevelInBranch(userId) {
  const user = await User.findByPk(userId);
  let maxLevel = 1;
  if (user && user.rank_id) {
    const userRank = await Rank.findByPk(user.rank_id);
    if (userRank && userRank.level) maxLevel = userRank.level;
  }
  const referrals = await Referral.findAll({ where: { referrer_id: userId } });
  for (const referral of referrals) {
    const childMax = await getMaxRankLevelInBranch(referral.referred_id);
    maxLevel = Math.max(maxLevel, childMax);
  }
  return maxLevel;
}

export const RankService = {
  async checkAndUpdateRank(userId) {
    const user = await User.findByPk(userId);
    if (!user) return { success: false, message: 'User not found' };
    const allRanks = await Rank.findAll({ order: [['level', 'ASC']] });
    let matchedRank = null;
    const personalSales = await UserSales.sum('amount', { where: { user_id: userId } }) || 0;

    const referrals = await Referral.findAll({ where: { referrer_id: userId } });
    const f1Ids = referrals.map(r => r.referred_id);

    let currentRankLevel = 1;
    if (user.rank_id) {
      const currentRank = await Rank.findByPk(user.rank_id);
      if (currentRank && currentRank.level) currentRankLevel = currentRank.level;
    }
    let nextFailDetail = null;
    for (const rank of allRanks) {
      if (rank.level <= currentRankLevel) continue;
      const condition = await RankCondition.findOne({ where: { rank: rank.level } });
      if (!condition) continue;
      let f1Count = 0;
      let f1Detail = [];
      if (condition.required_f1_count && condition.required_f1_level) {
        for (const f1Id of f1Ids) {
          const maxLevel = await getMaxRankLevelInBranch(f1Id);
          if (maxLevel >= condition.required_f1_level) f1Count++;
          f1Detail.push({ f1Id, maxLevel });
        }
      }
      const okPersonal = personalSales >= condition.required_personal_sales;
      const okF1 = f1Count >= (condition.required_f1_count || 0);
      if (okPersonal && okF1) {
        matchedRank = rank;
        break;
      } else if (!nextFailDetail) {
        nextFailDetail = {
          rank: rank.level,
          required_personal_sales: condition.required_personal_sales,
          current_personal_sales: personalSales,
          okPersonal,
          required_f1_count: condition.required_f1_count,
          required_f1_level: condition.required_f1_level,
          current_f1_count: f1Count,
          okF1,
          f1Detail
        };
      }
    }
    if (matchedRank) {
      const currentRank = await Rank.findByPk(user.rank_id);
      if (!currentRank || matchedRank.level > currentRank.level) {
        user.rank_id = matchedRank.id;
        await user.save();
        return { success: true, message: 'User rank updated', newRank: matchedRank };
      } else {
        return { success: false, message: 'User already at highest or equal rank', currentRank: currentRank.level, matchedRank: matchedRank.level };
      }
    }
    if (nextFailDetail) {
      let reasons = [];
      if (!nextFailDetail.okPersonal) reasons.push(`Thiếu doanh số cá nhân: cần ${nextFailDetail.required_personal_sales}, hiện tại ${nextFailDetail.current_personal_sales}`);
      if (!nextFailDetail.okF1) reasons.push(`Thiếu F1 đủ cấp: cần ${nextFailDetail.required_f1_count} F1 cấp ${nextFailDetail.required_f1_level}, hiện tại ${nextFailDetail.current_f1_count}`);
      return {
        success: false,
        message: 'User rank unchanged or no matching rank',
        reasons,
        detail: nextFailDetail
      };
    }
    return { success: false, message: 'User rank unchanged or no matching rank' };
  }
};
