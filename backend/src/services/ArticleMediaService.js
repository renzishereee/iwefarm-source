import path from 'path';
import { ArticleMedia } from '../models/index.js';
import Common from '../helpers/Common.js';

export const MAX_IMAGES_PER_ARTICLE = 50;
export const MAX_VIDEOS_PER_ARTICLE = 5;
export const MAX_VIDEO_BYTES = 200 * 1024 * 1024;

const VARIANTS = [
  { key: 'url', width: 1920, quality: 82 },
  { key: 'medium_url', width: 960, quality: 80 },
  { key: 'thumbnail_url', width: 400, quality: 75 },
];

let _sharp = null;
let _sharpTried = false;
const getSharp = async () => {
  if (_sharpTried) return _sharp;
  _sharpTried = true;
  try {
    const mod = await import('sharp');
    _sharp = mod.default || mod;
  } catch (e) {
    console.warn('⚠️ [bài viết] Không nạp được sharp, bỏ qua bước nén ảnh:', e.message);
    _sharp = null;
  }
  return _sharp;
};

const isVideoFile = (file = {}) => {
  const mime = String(file.mimetype || '').toLowerCase();
  const ext = path.extname(file.originalname || '').toLowerCase();
  return mime.startsWith('video/') || ['.mp4', '.mov', '.m4v'].includes(ext);
};

const putFile = async (file, folder, resourceType = 'image') => {
  const res = await Common.uploadFileTo(
    { buffer: file.buffer, originalname: file.originalname, mimetype: file.mimetype },
    folder,
    { resourceType, convertHeic: resourceType === 'image' },
  );
  return res?.secure_url || null;
};

const processImage = async (file) => {
  const originalUrl = await putFile(file, 'articles/original', 'image');
  const out = {
    type: 'image',
    original_url: originalUrl,
    original_size_bytes: file.buffer?.length || null,
    mime: file.mimetype || null,
    url: originalUrl,
    medium_url: originalUrl,
    thumbnail_url: originalUrl,
  };

  const sharp = await getSharp();
  if (!sharp) return out;

  try {
    const meta = await sharp(file.buffer).metadata();
    out.width = meta.width || null;
    out.height = meta.height || null;

    for (const v of VARIANTS) {
      const buf = await sharp(file.buffer)
        .rotate()
        .resize({ width: v.width, withoutEnlargement: true })
        .webp({ quality: v.quality })
        .toBuffer();
      const base = path.basename(file.originalname || 'anh', path.extname(file.originalname || '')) || 'anh';
      const url = await putFile(
        { buffer: buf, originalname: `${base}-${v.width}.webp`, mimetype: 'image/webp' },
        'articles',
        'image',
      );
      if (url) out[v.key] = url;
      if (v.key === 'url') out.size_bytes = buf.length;
    }
  } catch (e) {
    console.error('⚠️ [bài viết] Nén ảnh lỗi, dùng ảnh gốc:', e.message);
  }
  return out;
};

const processVideo = async (file, posterFile = null, durationMs = null) => {
  if ((file.buffer?.length || 0) > MAX_VIDEO_BYTES) {
    const err = new Error(`Video vượt quá ${Math.round(MAX_VIDEO_BYTES / 1024 / 1024)}MB`);
    err.statusCode = 400;
    throw err;
  }
  const url = await putFile(file, 'articles/video', 'video');
  let thumbnail_url = null;
  if (posterFile?.buffer?.length) {
    const sharp = await getSharp();
    if (sharp) {
      try {
        const buf = await sharp(posterFile.buffer).resize({ width: 960, withoutEnlargement: true }).webp({ quality: 78 }).toBuffer();
        thumbnail_url = await putFile({ buffer: buf, originalname: 'poster.webp', mimetype: 'image/webp' }, 'articles', 'image');
      } catch {  }
    }
    if (!thumbnail_url) thumbnail_url = await putFile(posterFile, 'articles', 'image');
  }
  return {
    type: 'video',
    url,
    original_url: url,
    thumbnail_url,
    medium_url: thumbnail_url,
    mime: file.mimetype || null,
    size_bytes: file.buffer?.length || null,
    original_size_bytes: file.buffer?.length || null,
    duration_ms: durationMs ? Number(durationMs) || null : null,
  };
};

export const ArticleMediaService = {
  isVideoFile,

  async countByType(articleId) {
    const rows = await ArticleMedia.findAll({
      where: { article_id: articleId },
      attributes: ['type'],
      raw: true,
    });
    return {
      image: rows.filter((r) => r.type === 'image').length,
      video: rows.filter((r) => r.type === 'video').length,
      total: rows.length,
    };
  },

  async addOne(articleId, file, { posterFile = null, durationMs = null, caption = null } = {}) {
    const counts = await this.countByType(articleId);
    const video = isVideoFile(file);

    if (video && counts.video >= MAX_VIDEOS_PER_ARTICLE) {
      const err = new Error(`Mỗi bài tối đa ${MAX_VIDEOS_PER_ARTICLE} video`);
      err.statusCode = 400;
      throw err;
    }
    if (!video && counts.image >= MAX_IMAGES_PER_ARTICLE) {
      const err = new Error(`Mỗi bài tối đa ${MAX_IMAGES_PER_ARTICLE} ảnh`);
      err.statusCode = 400;
      throw err;
    }

    const data = video
      ? await processVideo(file, posterFile, durationMs)
      : await processImage(file);

    const isFirst = counts.total === 0;
    const created = await ArticleMedia.create({
      ...data,
      article_id: articleId,
      caption: caption || null,
      sort_order: counts.total,
      is_cover: isFirst && data.type === 'image',
    });
    return created;
  },

  async list(articleId) {
    return ArticleMedia.findAll({
      where: { article_id: articleId },
      order: [['sort_order', 'ASC'], ['id', 'ASC']],
    });
  },

  async reorder(articleId, ids = []) {
    const rows = await ArticleMedia.findAll({ where: { article_id: articleId }, attributes: ['id'], raw: true });
    const valid = new Set(rows.map((r) => Number(r.id)));
    let order = 0;
    for (const rawId of ids) {
      const id = Number(rawId);
      if (!valid.has(id)) continue;
      await ArticleMedia.update({ sort_order: order += 1 }, { where: { id, article_id: articleId } });
    }
    return this.list(articleId);
  },

  async setCover(articleId, mediaId) {
    const media = await ArticleMedia.findOne({ where: { id: mediaId, article_id: articleId } });
    if (!media) {
      const err = new Error('Không tìm thấy ảnh trong bài viết này');
      err.statusCode = 404;
      throw err;
    }
    await ArticleMedia.update({ is_cover: false }, { where: { article_id: articleId } });
    await media.update({ is_cover: true });
    return media;
  },

  async remove(articleId, mediaId) {
    const media = await ArticleMedia.findOne({ where: { id: mediaId, article_id: articleId } });
    if (!media) {
      const err = new Error('Không tìm thấy tệp');
      err.statusCode = 404;
      throw err;
    }
    const urls = [media.url, media.original_url, media.thumbnail_url, media.medium_url].filter(Boolean);
    for (const u of new Set(urls)) {
      await Common.deleteImageOnCloudinary(u).catch(() => {});
    }
    const wasCover = media.is_cover;
    await media.destroy();

    if (wasCover) {
      const next = await ArticleMedia.findOne({
        where: { article_id: articleId, type: 'image' },
        order: [['sort_order', 'ASC'], ['id', 'ASC']],
      });
      if (next) await next.update({ is_cover: true });
      return next;
    }
    return null;
  },

  async coverUrlOf(articleId) {
    const cover = await ArticleMedia.findOne({
      where: { article_id: articleId, is_cover: true },
      order: [['sort_order', 'ASC']],
    });
    if (cover) return cover.medium_url || cover.url;
    const first = await ArticleMedia.findOne({
      where: { article_id: articleId, type: 'image' },
      order: [['sort_order', 'ASC'], ['id', 'ASC']],
    });
    return first ? (first.medium_url || first.url) : null;
  },
};

export default ArticleMediaService;
