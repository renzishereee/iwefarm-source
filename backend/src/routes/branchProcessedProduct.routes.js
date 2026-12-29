import express from 'express'
import {
  getBranchProducts,
  getBranchProductById,
  addProductToBranch,
  updateBranchProduct,
  removeProductFromBranch,
  getProductBranches,
  bulkAddProductsToBranch,
  createOrderFromProcessedGinseng,
  getProductsNotInBranch,
  getBranchProductsByManager
} from '../controllers/branchProcessedProduct.controller.js'
import { authenticateToken, authorize } from '../middlewares/auth.js'

const router = express.Router()

router.get('/', getBranchProducts)
router.get('/manager', getBranchProductsByManager)
router.get('/branches/:product_id', getProductBranches)
router.get('/:branch_id/products-not-in', getProductsNotInBranch)
router.get('/:branch_id/products', getBranchProducts)
router.get('/:branch_id/products/:product_id', getBranchProductById)

router.use(authenticateToken)

router.post('/order', createOrderFromProcessedGinseng)

router.post('/:branch_id/products', authorize(['admin']), addProductToBranch)
router.post('/:branch_id/products/bulk', authorize(['admin']), bulkAddProductsToBranch)
router.put('/:branch_id/products/:product_id', authorize(['admin']), updateBranchProduct)
router.delete('/:branch_id/products/:product_id', authorize(['admin']), removeProductFromBranch)

export default router
