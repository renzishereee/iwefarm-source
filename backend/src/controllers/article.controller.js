import { Article, User ,Category} from "../models/index.js";
import { Op } from "sequelize";
import Common from "../helpers/Common.js";
import { ArticleMedia } from "../models/index.js";
import ArticleMediaService from "../services/ArticleMediaService.js";
import { publishDueArticles } from "../cron/publishScheduledArticles.js";
import { nowVn } from "../helpers/vnTime.js";

const attachMedia = async (article) => {
  const plain = typeof article?.toJSON === "function" ? article.toJSON() : { ...article };
  const media = await ArticleMedia.findAll({
    where: { article_id: plain.id },
    order: [["sort_order", "ASC"], ["id", "ASC"]],
  });
  const list = media.map((m) => m.toJSON());
  plain.media = list;
  plain.image_count = list.filter((m) => m.type === "image").length;
  plain.video_count = list.filter((m) => m.type === "video").length;
  return plain;
};

const publishDueSafely = async () => {
  try { await publishDueArticles(); } catch (e) { console.error("publishDueArticles:", e.message); }
};

const PUBLIC_STATUS = ["published"];

const parsePositiveInt = (value, fallback = null) => {
  const number = Number(value);
  return Number.isInteger(number) && number > 0 ? number : fallback;
};

const parsePagination = (query, defaultLimit = 10) => {
  const page = parsePositiveInt(query.page, 1);
  const limit = Math.min(parsePositiveInt(query.limit, defaultLimit), 100);
  return { page, limit, offset: (page - 1) * limit };
};

const parseOptionalId = (value) => {
  if (value === undefined || value === null || value === "") return null;
  return parsePositiveInt(value);
};

export const getArticleBySlug = async (req, res) => {
  try {
    const { slug } = req.params;
    await publishDueSafely();
    const article = await Article.findOne({ where: { slug, is_active: true, status: { [Op.in]: PUBLIC_STATUS } } });
    if (!article) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy bài viết",
      });
    }
    let author_name = null;
    let author_avatar_url = null;
    if (article.author_id) {
      const user = await User.findByPk(article.author_id, { attributes: ["full_name", "avatar_url"] });
      author_name = user ? user.full_name : null;
      author_avatar_url = user ? user.avatar_url : null;
    }
    res.json({
      success: true,
      data: {
        ...(await attachMedia(article)),
        author_name,
        author_avatar_url,
      },
    });
  } catch (error) {
    console.error("Get article by slug error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi lấy thông tin bài viết",
    });
  }
};
export const getArticles = async (req, res) => {
  try {
    const { search, category_id } = req.query;
    const { page, limit, offset } = parsePagination(req.query);

    await publishDueSafely();
    const whereClause = { is_active: true, status: { [Op.in]: PUBLIC_STATUS } };

    if (search) {
      whereClause[Op.or] = [
        { title: { [Op.like]: `%${search}%` } },
        { content: { [Op.like]: `%${search}%` } },
        { excerpt: { [Op.like]: `%${search}%` } },
      ];
    }

    const categoryId = parseOptionalId(category_id);
    if (category_id !== undefined && categoryId === null) {
      return res.status(400).json({
        success: false,
        message: "category_id không hợp lệ",
      });
    }

    if (categoryId) {
      whereClause.category_id = categoryId;
    }
    
    const { count, rows } = await Article.findAndCountAll({
      where: whereClause,
      limit,
      offset,
      order: [["published_at", "DESC"]],
    });

    const articlesWithInfo = await Promise.all(rows.map(async (article) => {
      let author_name = null;
      let author_avatar_url = null;
      let category_name = null;
      if (article.author_id) {
        const user = await User.findByPk(article.author_id, { attributes: ["full_name", "avatar_url"] });
        author_name = user ? user.full_name : null;
        author_avatar_url = user ? user.avatar_url : null;
      }
      if (article.category_id) {
        const category = await Category.findByPk(article.category_id, { attributes: ["name"] });
        category_name = category ? category.name : null;
      }
      return {
        ...(await attachMedia(article)),
        author_name,
        author_avatar_url,
        category_name,
      };
    }));

    res.json({
      success: true,
      data: {
        articles: articlesWithInfo,
        pagination: {
          currentPage: page,
          totalPages: Math.ceil(count / limit),
          totalItems: count,
          itemsPerPage: limit,
        },
      },
    });
  } catch (error) {
    console.error("Get articles error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi lấy danh sách bài viết",
    });
  }
};
export const getArticlesByAdmin = async (req, res) => {
  try {
    const { search, category_id } = req.query;
    const { page, limit, offset } = parsePagination(req.query);

    await publishDueSafely();
    const whereClause = {};
    const status = String(req.query.status || "").trim();
    if (["draft", "scheduled", "published"].includes(status)) whereClause.status = status;

    if (search) {
      whereClause[Op.or] = [
        { title: { [Op.like]: `%${search}%` } },
        { content: { [Op.like]: `%${search}%` } },
        { excerpt: { [Op.like]: `%${search}%` } },
      ];
    }

    const categoryId = parseOptionalId(category_id);
    if (category_id !== undefined && categoryId === null) {
      return res.status(400).json({
        success: false,
        message: "category_id không hợp lệ",
      });
    }

    if (categoryId) {
      whereClause.category_id = categoryId;
    }
    
    const { count, rows } = await Article.findAndCountAll({
      where: whereClause,
      limit,
      offset,
      order: [["published_at", "DESC"]],
    });

    const articlesWithInfo = await Promise.all(rows.map(async (article) => {
      let author_name = null;
      let author_avatar_url = null;
      let category_name = null;
      if (article.author_id) {
        const user = await User.findByPk(article.author_id, { attributes: ["full_name", "avatar_url"] });
        author_name = user ? user.full_name : null;
        author_avatar_url = user ? user.avatar_url : null;
      }
      if (article.category_id) {
        const category = await Category.findByPk(article.category_id, { attributes: ["name"] });
        category_name = category ? category.name : null;
      }
      return {
        ...(await attachMedia(article)),
        author_name,
        author_avatar_url,
        category_name,
      };
    }));

    res.json({
      success: true,
      data: {
        articles: articlesWithInfo,
        pagination: {
          currentPage: page,
          totalPages: Math.ceil(count / limit),
          totalItems: count,
          itemsPerPage: limit,
        },
      },
    });
  } catch (error) {
    console.error("Get articles error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi lấy danh sách bài viết",
    });
  }
};

export const getArticleById = async (req, res) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({
        success: false,
        message: "ID bài viết không hợp lệ",
      });
    }

    const article = await Article.findByPk(id, {
    });

    if (!article) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy bài viết",
      });
    }

    res.json({
      success: true,
      data: await attachMedia(article),
    });
  } catch (error) {
    console.error("Get article by ID error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi lấy thông tin bài viết",
    });
  }
};

export const createArticle = async (req, res) => {
  try {
    const {
      title,
      slug,
      content,
      excerpt,
      category_id,
      author_id,
      published_at,
      is_active = true,
      status,
      scheduled_at,
    } = req.body;

    if (!title || !slug) {
      return res.status(400).json({
        success: false,
        message: "Tiêu đề và slug là bắt buộc",
      });
    }

    const categoryId = parseOptionalId(category_id);
    if (category_id !== undefined && categoryId === null) {
      return res.status(400).json({
        success: false,
        message: "category_id không hợp lệ",
      });
    }

    const existingArticle = await Article.findOne({ where: { slug } });
    if (existingArticle) {
      return res.status(400).json({
        success: false,
        message: "Slug này đã tồn tại",
      });
    }

    let image_url = null;
    if (req.file) {
      const uploadResult = await Common.uploadImageToCloudinary(req.file);
      image_url = uploadResult.secure_url;
    }

    const wantStatus = ["draft", "scheduled", "published"].includes(status) ? status : "published";
    const scheduledAt = wantStatus === "scheduled" && scheduled_at ? new Date(scheduled_at) : null;
    if (wantStatus === "scheduled" && !scheduledAt) {
      return res.status(400).json({ success: false, message: "Đăng theo lịch phải có thời điểm hẹn" });
    }

    const articleData = {
      title,
      slug,
      content,
      excerpt,
      category_id: categoryId,
      author_id: author_id || req.user?.id,
      published_at: wantStatus === "published" ? (published_at || nowVn()) : (published_at || null),
      is_active,
      image_url,
      status: wantStatus,
      scheduled_at: scheduledAt,
    };

    const article = await Article.create(articleData);

    res.status(201).json({
      success: true,
      message: "Tạo bài viết thành công",
      data: article,
    });
  } catch (error) {
    console.error("Create article error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi tạo bài viết",
    });
  }
};

export const updateArticle = async (req, res) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({
        success: false,
        message: "ID bài viết không hợp lệ",
      });
    }
    const {
      title,
      slug,
      content,
      excerpt,
      category_id,
      published_at,
      is_active,
      status,
      scheduled_at,
    } = req.body;

    const article = await Article.findByPk(id);
    if (!article) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy bài viết",
      });
    }

    const categoryId = parseOptionalId(category_id);
    if (category_id !== undefined && categoryId === null) {
      return res.status(400).json({
        success: false,
        message: "category_id không hợp lệ",
      });
    }

    if (slug && slug !== article.slug) {
      const existingArticle = await Article.findOne({ where: { slug } });
      if (existingArticle) {
        return res.status(400).json({
          success: false,
          message: "Slug này đã tồn tại",
        });
      }
    }

    let image_url = article.image_url;
    if (req.file) {
      if (image_url) {
        await Common.deleteImageOnCloudinary(image_url);
      }
      const uploadResult = await Common.uploadImageToCloudinary(req.file);
      image_url = uploadResult.secure_url;
    }

    const updateData = {};
    if (title !== undefined) updateData.title = title;
    if (slug !== undefined) updateData.slug = slug;
    if (content !== undefined) updateData.content = content;
    if (excerpt !== undefined) updateData.excerpt = excerpt;
    if (category_id !== undefined)
      updateData.category_id = categoryId;
    if (published_at !== undefined) updateData.published_at = published_at;
    if (is_active !== undefined) updateData.is_active = is_active;
    if (status !== undefined && ["draft", "scheduled", "published"].includes(status)) {
      updateData.status = status;
      if (status === "scheduled") {
        const when = scheduled_at ? new Date(scheduled_at) : null;
        if (!when) {
          return res.status(400).json({ success: false, message: "Đăng theo lịch phải có thời điểm hẹn" });
        }
        updateData.scheduled_at = when;
      } else {
        updateData.scheduled_at = null;
        if (status === "published" && !article.published_at && published_at === undefined) {
          updateData.published_at = nowVn();
        }
      }
    } else if (scheduled_at !== undefined) {
      updateData.scheduled_at = scheduled_at ? new Date(scheduled_at) : null;
    }
    updateData.image_url = image_url;

    await article.update(updateData);

    res.json({
      success: true,
      message: "Cập nhật bài viết thành công",
      data: article,
    });
  } catch (error) {
    console.error("Update article error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi cập nhật bài viết",
    });
  }
};

export const deleteArticle = async (req, res) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({
        success: false,
        message: "ID bài viết không hợp lệ",
      });
    }

    const article = await Article.findByPk(id);
    if (!article) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy bài viết",
      });
    }

    if (article.image_url) {
      await Common.deleteImageOnCloudinary(article.image_url);
    }

    const mediaRows = await ArticleMediaService.list(id);
    for (const m of mediaRows) {
      await ArticleMediaService.remove(id, m.id).catch(() => {});
    }
    if (article.pdf_url) await Common.deleteImageOnCloudinary(article.pdf_url).catch(() => {});

    await article.destroy();

    res.json({
      success: true,
      message: "Xóa bài viết thành công",
    });
  } catch (error) {
    console.error("Delete article error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi xóa bài viết",
    });
  }
};
