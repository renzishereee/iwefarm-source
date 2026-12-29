import { Article, ArticleMedia, User, Category } from '../models/index.js';
import Common from '../helpers/Common.js';
import { renderContractPdf } from './ContractService.js';
import { nowVn } from '../helpers/vnTime.js';

const esc = (s) => String(s ?? '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const fmtVn = (value) => {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  const p = (n) => String(n).padStart(2, '0');
  return `${p(d.getUTCDate())}/${p(d.getUTCMonth() + 1)}/${d.getUTCFullYear()}`;
};

const pickPdfImage = (m) => m.medium_url || m.thumbnail_url || m.url;

const buildHtml = ({ article, media, authorName, categoryName }) => {
  const images = media.filter((m) => m.type === 'image');
  const videos = media.filter((m) => m.type === 'video');

  const imagesHtml = images.map((m) => `
      <figure class="ph">
        <img src="${esc(pickPdfImage(m))}" />
        ${m.caption ? `<figcaption>${esc(m.caption)}</figcaption>` : ''}
      </figure>`).join('');

  const videosHtml = videos.length
    ? `<div class="videos"><h2>Video trong bài (${videos.length})</h2><ul>${videos
        .map((m) => `<li>${esc(m.caption || 'Video')} — <span class="u">${esc(m.url)}</span></li>`)
        .join('')}</ul><p class="note">Bản PDF không phát được video; hãy mở đường dẫn ở trên để xem.</p></div>`
    : '';

  return `<!doctype html><html lang="vi"><head><meta charset="utf-8"><style>
    * { box-sizing: border-box; }
    body { font-family: "DejaVu Sans", "Noto Sans", Arial, sans-serif; color: #14261a; font-size: 12.5px; line-height: 1.6; }
    h1 { font-size: 22px; margin: 0 0 6px; color: #14532d; }
    .meta { color: #6b7280; font-size: 11px; margin-bottom: 14px; }
    .excerpt { background: #f0fdf4; border-left: 3px solid #16a34a; padding: 8px 12px; margin-bottom: 14px; }
    .content img { max-width: 100%; height: auto; }
    .content table { width: 100%; border-collapse: collapse; }
    .content td, .content th { border: 1px solid #d1d5db; padding: 4px 6px; }
    .gallery { margin-top: 16px; }
    .ph { margin: 0 0 10px; page-break-inside: avoid; }
    .ph img { width: 100%; height: auto; border-radius: 6px; }
    figcaption { color: #6b7280; font-size: 10.5px; margin-top: 3px; }
    h2 { font-size: 14px; color: #14532d; margin: 18px 0 8px; }
    .videos ul { padding-left: 18px; }
    .u { color: #2563eb; word-break: break-all; }
    .note { color: #6b7280; font-size: 10.5px; }
    footer { margin-top: 20px; border-top: 1px solid #e5e7eb; padding-top: 6px; color: #9ca3af; font-size: 10px; }
  </style></head><body>
    <h1>${esc(article.title)}</h1>
    <div class="meta">
      ${categoryName ? `${esc(categoryName)} · ` : ''}${authorName ? `${esc(authorName)} · ` : ''}${esc(fmtVn(article.published_at))}
    </div>
    ${article.excerpt ? `<div class="excerpt">${esc(article.excerpt)}</div>` : ''}
    <div class="content">${article.content || ''}</div>
    ${images.length ? `<div class="gallery"><h2>Bộ ảnh (${images.length})</h2>${imagesHtml}</div>` : ''}
    ${videosHtml}
    <footer>iWE FARM — xuất ngày ${esc(fmtVn(nowVn()))}</footer>
  </body></html>`;
};

export const generateArticlePdf = async (articleId) => {
  const article = await Article.findByPk(articleId);
  if (!article) {
    const err = new Error('Không tìm thấy bài viết');
    err.statusCode = 404;
    throw err;
  }

  const media = await ArticleMedia.findAll({
    where: { article_id: articleId },
    order: [['sort_order', 'ASC'], ['id', 'ASC']],
  });
  const author = article.author_id ? await User.findByPk(article.author_id, { attributes: ['full_name'] }) : null;
  const category = article.category_id ? await Category.findByPk(article.category_id, { attributes: ['name'] }) : null;

  const html = buildHtml({
    article,
    media,
    authorName: author?.full_name || null,
    categoryName: category?.name || null,
  });

  const buffer = await renderContractPdf(html);
  const safeSlug = String(article.slug || `bai-viet-${articleId}`).replace(/[^a-zA-Z0-9-_]/g, '').slice(0, 80);
  const uploaded = await Common.uploadFileTo(
    { buffer, originalname: `${safeSlug || 'bai-viet'}.pdf`, mimetype: 'application/pdf' },
    'articles/pdf',
    { resourceType: 'raw' },
  );

  const generatedAt = nowVn();
  await article.update({ pdf_url: uploaded.secure_url, pdf_generated_at: generatedAt });

  return { url: uploaded.secure_url, generatedAt, sizeBytes: buffer.length };
};

export default { generateArticlePdf };
