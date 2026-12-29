import { Op } from 'sequelize';
import { BedImage } from '../models/index.js';
import { nowVn } from '../helpers/vnTime.js';

const clean = (list) => [...new Set(
  (Array.isArray(list) ? list : [])
    .map((v) => (typeof v === 'string' ? v.trim() : (v?.url ? String(v.url).trim() : '')))
    .filter(Boolean),
)];

export const syncBedImages = async (bedId, urls, { userId = null, transaction = null, captions = {} } = {}) => {
  const bed = Number(bedId);
  if (!bed) return { current: 0, archived: 0, added: 0 };
  const wanted = clean(urls);

  const existing = await BedImage.findAll({ where: { bed_id: bed }, transaction });
  const byUrl = new Map(existing.map((row) => [row.url, row]));
  const batchAt = nowVn();

  let added = 0;
  let archived = 0;

  for (const row of existing) {
    if (row.status === 'current' && !wanted.includes(row.url)) {
      row.status = 'archived';
      row.archived_at = batchAt;
      row.is_cover = false;
      await row.save({ transaction });
      archived += 1;
    }
  }

  for (let i = 0; i < wanted.length; i += 1) {
    const url = wanted[i];
    const row = byUrl.get(url);
    if (row) {
      row.status = 'current';
      row.archived_at = null;
      row.sort_order = i;
      row.is_cover = i === 0;
      if (captions[url] !== undefined) row.caption = captions[url];
      await row.save({ transaction });
    } else {
      await BedImage.create({
        bed_id: bed,
        url,
        caption: captions[url] ?? null,
        sort_order: i,
        is_cover: i === 0,
        status: 'current',
        batch_at: batchAt,
        uploaded_by: userId,
        created_at: batchAt,
      }, { transaction });
      added += 1;
    }
  }

  return { current: wanted.length, archived, added };
};

export const getCurrentBedImages = async (bedId, transaction = null) => BedImage.findAll({
  where: { bed_id: Number(bedId), status: 'current' },
  order: [['is_cover', 'DESC'], ['sort_order', 'ASC'], ['id', 'ASC']],
  transaction,
});

export const getCurrentImagesForBeds = async (bedIds, transaction = null) => {
  const ids = [...new Set((bedIds || []).map(Number).filter(Boolean))];
  const map = new Map(ids.map((id) => [id, []]));
  if (!ids.length) return map;
  const rows = await BedImage.findAll({
    where: { bed_id: { [Op.in]: ids }, status: 'current' },
    order: [['is_cover', 'DESC'], ['sort_order', 'ASC'], ['id', 'ASC']],
    transaction,
  });
  for (const row of rows) {
    const list = map.get(Number(row.bed_id));
    if (list) list.push(row.url);
  }
  return map;
};

export const getBedImageHistory = async (bedId) => {
  const rows = await BedImage.findAll({
    where: { bed_id: Number(bedId) },
    order: [['batch_at', 'DESC'], ['sort_order', 'ASC'], ['id', 'ASC']],
  });
  const current = rows
    .filter((r) => r.status === 'current')
    .sort((a, b) => (b.is_cover - a.is_cover) || (a.sort_order - b.sort_order) || (a.id - b.id))
    .map((r) => ({ id: r.id, url: r.url, caption: r.caption, is_cover: !!r.is_cover }));

  const groups = new Map();
  for (const r of rows) {
    const key = r.batch_at ? new Date(r.batch_at).toISOString() : 'unknown';
    if (!groups.has(key)) groups.set(key, { batch_at: r.batch_at, images: [], has_current: false });
    const g = groups.get(key);
    g.images.push({
      id: r.id,
      url: r.url,
      caption: r.caption,
      status: r.status,
      archived_at: r.archived_at,
    });
    if (r.status === 'current') g.has_current = true;
  }
  const history = [...groups.values()]
    .sort((a, b) => new Date(b.batch_at || 0) - new Date(a.batch_at || 0))
    .map((g) => ({ batch_at: g.batch_at, is_current: g.has_current, images: g.images }));

  return { current, history };
};

export default { syncBedImages, getCurrentBedImages, getCurrentImagesForBeds, getBedImageHistory };
