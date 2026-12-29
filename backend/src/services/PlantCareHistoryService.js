import { Op } from 'sequelize';
import { PlantCareHistory, User } from '../models/index.js';

const creatorInclude = {
  model: User,
  as: 'creator',
  attributes: ['id', 'full_name', 'email', 'phone', 'role'],
};

const normalizeLimit = (limit = 50) => {
  const parsed = Number.parseInt(limit, 10);
  if (Number.isNaN(parsed)) return 50;
  return Math.min(Math.max(parsed, 1), 200);
};

export const serializeCareHistory = (history) => {
  const data = typeof history?.toJSON === 'function' ? history.toJSON() : history;
  if (!data) return data;

  const creator = data.creator || null;
  return {
    ...data,
    creator_name: creator?.full_name || creator?.email || creator?.phone || null,
  };
};

export const getCareHistoriesForProduct = async (product, options = {}) => {
  const {
    includeBedScoped = true,
    includeProductScoped = true,
    limit = 50,
  } = options;

  const conditions = [];
  if (includeBedScoped && product?.bed_id) {
    conditions.push({ scope: 'bed', bed_id: product.bed_id });
  }
  if (includeProductScoped && product?.id) {
    conditions.push({ scope: 'product', product_id: product.id });
  }

  if (!conditions.length) return [];

  const histories = await PlantCareHistory.findAll({
    where: { [Op.or]: conditions },
    include: [creatorInclude],
    order: [
      ['care_date', 'DESC'],
      ['created_at', 'DESC'],
    ],
    limit: normalizeLimit(limit),
  });

  return histories.map(serializeCareHistory);
};

export const getCareHistoriesForBed = async (bedId, options = {}) => {
  const histories = await PlantCareHistory.findAll({
    where: { scope: 'bed', bed_id: bedId },
    include: [creatorInclude],
    order: [
      ['care_date', 'DESC'],
      ['created_at', 'DESC'],
    ],
    limit: normalizeLimit(options.limit),
  });

  return histories.map(serializeCareHistory);
};

export const careHistoryCreatorInclude = creatorInclude;
