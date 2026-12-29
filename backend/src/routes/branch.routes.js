import express from 'express'
import {
  getBranches,
  getBranchById,
  getBranchByCode,
  createBranch,
  updateBranch,
  deleteBranch,
  getBranchMembers,
  upsertBranchMember,
  removeBranchMember,
} from '../controllers/branch.controller.js'
import { authenticateToken, authorize } from '../middlewares/auth.js'
import upload from '../middlewares/MulterMiddleware.js';

const router = express.Router()

router.get('/', getBranches)
router.get('/code/:code', getBranchByCode)
router.get('/by-code/:code', getBranchByCode)
router.get('/:id', getBranchById)

router.use(authenticateToken)

router.post('/', authorize(['admin']), upload.single('image'), createBranch)
router.get('/:id/members', authorize(['admin', 'staff', 'manager']), getBranchMembers)
router.post('/:id/members', authorize(['admin']), upsertBranchMember)
router.delete('/:id/members/:userId', authorize(['admin']), removeBranchMember)
router.put('/:id', authorize(['admin']), upload.single('image'), updateBranch)
router.delete('/:id', authorize(['admin']), deleteBranch)

export default router
