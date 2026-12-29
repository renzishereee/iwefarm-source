import { Rank } from '../models/Rank.js';
import { User } from '../models/User.js';
import { UserSales } from '../models/UserSales.js';
import { Referral } from '../models/Referral.js';
import { sequelize } from '../config/database.js';

const parsePositiveInt = (value, fallback = null) => {
  const number = Number(value);
  return Number.isInteger(number) && number > 0 ? number : fallback;
};

const parsePagination = (query, defaultLimit = 20) => {
  const page = parsePositiveInt(query.page, 1);
  const limit = Math.min(parsePositiveInt(query.limit, defaultLimit), 100);
  return { page, limit, offset: (page - 1) * limit };
};

export const RankTreeController = {
  async getRankTree(req, res) {
    try {
      const ranks = await Rank.findAll({
        order: [['level', 'ASC']]
      });

      const rankTree = await Promise.all(ranks.map(async (rank) => {
        const usersInRank = await User.findAll({
          where: { rank_id: rank.id },
          attributes: ['id', 'full_name', 'referral_code', 'referred_by', 'created_at']
        });

        const usersWithDetails = await Promise.all(usersInRank.map(async (user) => {
          const totalRevenue = await UserSales.sum('amount', {
            where: { user_id: user.id }
          }) || 0;

          const directReferrals = await User.findAll({
            where: { referred_by: user.id },
            attributes: ['id', 'full_name', 'referral_code', 'rank_id', 'created_at'],
            include: [{
              model: Rank,
              as: 'rank',
              attributes: ['id', 'name', 'level', 'color']
            }]
          });

          const referralsWithRevenue = await Promise.all(directReferrals.map(async (referral) => {
            const referralRevenue = await UserSales.sum('amount', {
              where: { user_id: referral.id }
            }) || 0;

            return {
              ...referral.toJSON(),
              total_revenue: parseFloat(referralRevenue)
            };
          }));

          const totalDownlineCount = await Referral.count({
            where: { referrer_id: user.id }
          });

          return {
            ...user.toJSON(),
            total_revenue: parseFloat(totalRevenue),
            direct_referrals: referralsWithRevenue,
            direct_referrals_count: directReferrals.length,
            total_downline_count: totalDownlineCount
          };
        }));

        const rankTotalRevenue = usersWithDetails.reduce((sum, user) => sum + user.total_revenue, 0);

        return {
          rank: {
            ...rank.toJSON(),
            total_revenue: rankTotalRevenue,
            users_count: usersInRank.length
          },
          users: usersWithDetails
        };
      }));

      res.json({
        success: true,
        data: rankTree,
        summary: {
          total_ranks: ranks.length,
          total_users: rankTree.reduce((sum, rank) => sum + rank.users.length, 0),
          total_revenue: rankTree.reduce((sum, rank) => sum + rank.rank.total_revenue, 0)
        }
      });
    } catch (err) {
      console.error('Error in getRankTree:', err);
      res.status(500).json({ error: 'Internal server error' });
    }
  },

  async getRankDetail(req, res) {
    try {
      const rankId = parsePositiveInt(req.params.rankId);
      if (!rankId) {
        return res.status(400).json({ error: 'rankId không hợp lệ' });
      }
      
      const rank = await Rank.findByPk(rankId);
      if (!rank) {
        return res.status(404).json({ error: 'Rank không tồn tại' });
      }

      const { page, limit, offset } = parsePagination(req.query);

      const { count, rows: users } = await User.findAndCountAll({
        where: { rank_id: rankId },
        attributes: ['id', 'full_name', 'referral_code', 'referred_by', 'created_at'],
        limit,
        offset,
        order: [['created_at', 'DESC']]
      });

      const usersWithDetails = await Promise.all(users.map(async (user) => {
        const totalRevenue = await UserSales.sum('amount', {
          where: { user_id: user.id }
        }) || 0;

        const directReferralsCount = await User.count({
          where: { referred_by: user.id }
        });

        const totalDownlineCount = await Referral.count({
          where: { referrer_id: user.id }
        });

        return {
          ...user.toJSON(),
          total_revenue: parseFloat(totalRevenue),
          direct_referrals_count: directReferralsCount,
          total_downline_count: totalDownlineCount
        };
      }));

      res.json({
        success: true,
        data: {
          rank: rank.toJSON(),
          users: usersWithDetails,
          pagination: {
            current_page: page,
            total_pages: Math.ceil(count / limit),
            total_users: count,
            per_page: limit
          }
        }
      });
    } catch (err) {
      console.error('Error in getRankDetail:', err);
      res.status(500).json({ error: 'Internal server error' });
    }
  },

  async getUserDownlineTree(req, res) {
    try {
      const userId = parsePositiveInt(req.params.userId);
      if (!userId) {
        return res.status(400).json({ error: 'userId không hợp lệ' });
      }
      const maxLevel = Math.min(parsePositiveInt(req.query.maxLevel, 5), 10);

      const user = await User.findByPk(userId, {
        attributes: ['id', 'full_name', 'referral_code', 'rank_id'],
        include: [{
          model: Rank,
          as: 'rank',
          attributes: ['id', 'name', 'level', 'color']
        }]
      });

      if (!user) {
        return res.status(404).json({ error: 'User không tồn tại' });
      }

      const buildDownlineTree = async (parentId, currentLevel = 1) => {
        if (currentLevel > maxLevel) return [];

        const directReferrals = await User.findAll({
          where: { referred_by: parentId },
          attributes: ['id', 'full_name', 'referral_code', 'rank_id', 'created_at'],
          include: [{
            model: Rank,
            as: 'rank',
            attributes: ['id', 'name', 'level', 'color']
          }]
        });

        return await Promise.all(directReferrals.map(async (referral) => {
          const totalRevenue = await UserSales.sum('amount', {
            where: { user_id: referral.id }
          }) || 0;

          const children = await buildDownlineTree(referral.id, currentLevel + 1);

          return {
            ...referral.toJSON(),
            total_revenue: parseFloat(totalRevenue),
            level: currentLevel,
            children: children,
            children_count: children.length
          };
        }));
      };

      const userRevenue = await UserSales.sum('amount', {
        where: { user_id: userId }
      }) || 0;

      const downlineTree = await buildDownlineTree(userId);

      res.json({
        success: true,
        data: {
          user: {
            ...user.toJSON(),
            total_revenue: parseFloat(userRevenue)
          },
          downline_tree: downlineTree,
          max_level_shown: maxLevel
        }
      });
    } catch (err) {
      console.error('Error in getUserDownlineTree:', err);
      res.status(500).json({ error: 'Internal server error' });
    }
  },

  async getRankStatistics(req, res) {
    try {
      const rankStats = await sequelize.query(`
        SELECT 
          r.id,
          r.name,
          r.level,
          r.color,
          r.required_revenue,
          COUNT(u.id) as users_count,
          COALESCE(SUM(us.total_revenue), 0) as total_revenue
        FROM ranks r
        LEFT JOIN users u ON u.rank_id = r.id
        LEFT JOIN (
          SELECT user_id, SUM(amount) as total_revenue
          FROM user_sales 
          GROUP BY user_id
        ) us ON us.user_id = u.id
        GROUP BY r.id, r.name, r.level, r.color, r.required_revenue
        ORDER BY r.level ASC
      `, {
        type: sequelize.QueryTypes.SELECT
      });

      const referralStats = await sequelize.query(`
        SELECT 
          level,
          COUNT(*) as referral_count
        FROM referrals
        GROUP BY level
        ORDER BY level ASC
      `, {
        type: sequelize.QueryTypes.SELECT
      });

      const topPerformers = await sequelize.query(`
        SELECT 
          u.id,
          u.full_name,
          u.referral_code,
          r.name as rank_name,
          r.color as rank_color,
          COALESCE(us.total_revenue, 0) as total_revenue,
          COUNT(ref.id) as direct_referrals_count
        FROM users u
        LEFT JOIN ranks r ON r.id = u.rank_id
        LEFT JOIN (
          SELECT user_id, SUM(amount) as total_revenue
          FROM user_sales 
          GROUP BY user_id
        ) us ON us.user_id = u.id
        LEFT JOIN users ref ON ref.referred_by = u.id
        GROUP BY u.id, u.full_name, u.referral_code, r.name, r.color, us.total_revenue
        ORDER BY total_revenue DESC
        LIMIT 10
      `, {
        type: sequelize.QueryTypes.SELECT
      });

      res.json({
        success: true,
        data: {
          rank_statistics: rankStats.map(stat => ({
            ...stat,
            total_revenue: parseFloat(stat.total_revenue),
            required_revenue: parseFloat(stat.required_revenue)
          })),
          referral_statistics: referralStats.map(stat => ({
            level: parseInt(stat.level),
            referral_count: parseInt(stat.referral_count)
          })),
          top_performers: topPerformers.map(performer => ({
            ...performer,
            total_revenue: parseFloat(performer.total_revenue),
            direct_referrals_count: parseInt(performer.direct_referrals_count)
          }))
        }
      });
    } catch (err) {
      console.error('Error in getRankStatistics:', err);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
};
