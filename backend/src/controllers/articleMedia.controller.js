import { Article } from '../models/index.js';
import ArticleMediaService, {
  MAX_IMAGES_PER_ARTICLE,
  MAX_VIDEOS_PER_ARTICLE,
} from '../services/ArticleMediaService.js';
import { generateArticlePdf } from '../services/ArticlePdfService.js';

const parseId = (v) => {
  const n = Number(v);
  return Number.isInteger(n) && n > 0 ? n : null;
};

const fail = (res, error, fallback) => {
  const status = error?.statusCode || 500;
  if (status === 500) console.error(`${fallback}:`, error);
  return res.status(status).json({ success: false, message: error?.message || fallback });
};

const mustFindArticle = async (id) => {
  const article = await Article.findByPk(id);
  if (!article) {
    const err = new Error('Không tìm thấy bài viết');
    err.statusCode = 404;
    throw err;
  }
  return article;
};

const syncCover = async (article) => {
  const cover = await ArticleMediaService.coverUrlOf(article.id);
  if (cover && cover !== article.image_url) await article.update({ image_url: cover });
};

export const listArticleMedia = async (req, res) => {
  try {
    const id = parseId(req.params.id);
    if (!id) return res.status(400).json({ success: false, message: 'ID bài viết không hợp lệ' });
    const media = await ArticleMediaService.list(id);
    const counts = await ArticleMediaService.countByType(id);
    return res.json({
      success: true,
      data: {
        media,
        counts,
        limits: { images: MAX_IMAGES_PER_ARTICLE, videos: MAX_VIDEOS_PER_ARTICLE },
      },
    });
  } catch (error) {
    return fail(res, error, 'Lỗi server khi lấy ảnh/video bài viết');
  }
};

export const uploadArticleMedia = async (req, res) => {
  try {
    const id = parseId(req.params.id);
    if (!id) return res.status(400).json({ success: false, message: 'ID bài viết không hợp lệ' });
    const article = await mustFindArticle(id);

    const file = req.files?.file?.[0] || req.file || null;
    if (!file) return res.status(400).json({ success: false, message: 'Chưa chọn tệp' });
    const posterFile = req.files?.poster?.[0] || null;

    const media = await ArticleMediaService.addOne(article.id, file, {
      posterFile,
      durationMs: req.body?.duration_ms || null,
      caption: req.body?.caption || null,
    });
    await syncCover(article);

    return res.status(201).json({ success: true, message: 'Đã tải lên', data: media });
  } catch (error) {
    return fail(res, error, 'Lỗi server khi tải ảnh/video');
  }
};

export const reorderArticleMedia = async (req, res) => {
  try {
    const id = parseId(req.params.id);
    if (!id) return res.status(400).json({ success: false, message: 'ID bài viết không hợp lệ' });
    const article = await mustFindArticle(id);
    const ids = Array.isArray(req.body?.ids) ? req.body.ids : [];
    if (!ids.length) return res.status(400).json({ success: false, message: 'Thiếu danh sách thứ tự' });

    const media = await ArticleMediaService.reorder(article.id, ids);
    await syncCover(article);
    return res.json({ success: true, message: 'Đã lưu thứ tự', data: media });
  } catch (error) {
    return fail(res, error, 'Lỗi server khi sắp xếp');
  }
};

export const setArticleCover = async (req, res) => {
  try {
    const id = parseId(req.params.id);
    const mediaId = parseId(req.params.mediaId);
    if (!id || !mediaId) return res.status(400).json({ success: false, message: 'Tham số không hợp lệ' });
    const article = await mustFindArticle(id);

    const media = await ArticleMediaService.setCover(article.id, mediaId);
    await article.update({ image_url: media.medium_url || media.url });
    return res.json({ success: true, message: 'Đã đặt làm ảnh bìa', data: media });
  } catch (error) {
    return fail(res, error, 'Lỗi server khi đặt ảnh bìa');
  }
};

export const deleteArticleMedia = async (req, res) => {
  try {
    const id = parseId(req.params.id);
    const mediaId = parseId(req.params.mediaId);
    if (!id || !mediaId) return res.status(400).json({ success: false, message: 'Tham số không hợp lệ' });
    const article = await mustFindArticle(id);

    await ArticleMediaService.remove(article.id, mediaId);
    const cover = await ArticleMediaService.coverUrlOf(article.id);
    await article.update({ image_url: cover });
    return res.json({ success: true, message: 'Đã xoá' });
  } catch (error) {
    return fail(res, error, 'Lỗi server khi xoá tệp');
  }
};

export const exportArticlePdf = async (req, res) => {
  try {
    const id = parseId(req.params.id);
    if (!id) return res.status(400).json({ success: false, message: 'ID bài viết không hợp lệ' });
    await mustFindArticle(id);

    const result = await generateArticlePdf(id);
    return res.json({
      success: true,
      message: 'Đã xuất PDF',
      data: { pdf_url: result.url, pdf_generated_at: result.generatedAt, size_bytes: result.sizeBytes },
    });
  } catch (error) {
    return fail(res, error, 'Lỗi server khi xuất PDF');
  }
};
