import express from 'express'
import {
  getArticles,
  getArticleById,
  getArticleBySlug,
  createArticle,
  updateArticle,
  deleteArticle,
  getArticlesByAdmin
} from '../controllers/article.controller.js'
import { authenticateToken, authorize } from '../middlewares/auth.js'
import MulterMiddleware from '../middlewares/MulterMiddleware.js'
import MulterMedia from '../middlewares/MulterMediaMiddleware.js'
import {
  listArticleMedia,
  uploadArticleMedia,
  reorderArticleMedia,
  setArticleCover,
  deleteArticleMedia,
  exportArticlePdf,
} from '../controllers/articleMedia.controller.js'

const router = express.Router()

router.get('/', getArticles)
router.get('/admin/get', authenticateToken, authorize(['admin']), getArticlesByAdmin)
router.get('/:id/media', listArticleMedia)
router.get('/:slug', getArticleBySlug)

router.use(authenticateToken);

router.post('/', authorize(['admin', 'provider']), MulterMiddleware.single('image_url'), createArticle)
router.put('/:id', authorize(['admin', 'provider']), MulterMiddleware.single('image_url'), updateArticle)
router.delete('/:id', authorize(['admin', 'provider']), deleteArticle)

router.post('/:id/media', authorize(['admin', 'provider']),
  MulterMedia.fields([{ name: 'file', maxCount: 1 }, { name: 'poster', maxCount: 1 }]), uploadArticleMedia)
router.put('/:id/media/order', authorize(['admin', 'provider']), reorderArticleMedia)
router.put('/:id/media/:mediaId/cover', authorize(['admin', 'provider']), setArticleCover)
router.delete('/:id/media/:mediaId', authorize(['admin', 'provider']), deleteArticleMedia)
router.post('/:id/pdf', authorize(['admin', 'provider']), exportArticlePdf)

export default router
