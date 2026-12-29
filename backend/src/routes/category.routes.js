import express from 'express'
import {
  getCategories,
  getCategoryById,
  createCategory,
  updateCategory,
  deleteCategory,
  getCategoriesWithProducts
} from '../controllers/category.controller.js'
import { authenticateToken, authorize } from '../middlewares/auth.js'
import upload from '../middlewares/MulterMiddleware.js'

const router = express.Router()

router.get('/', getCategories)
router.get('/with-products', getCategoriesWithProducts);
router.get('/:id', getCategoryById)

router.use(authenticateToken);

router.post('/', authorize(['admin']), upload.single('image'), createCategory)
router.put('/:id', authorize(['admin']), upload.single('image'), updateCategory)
router.delete('/:id', authorize(['admin']), deleteCategory)

export default router
