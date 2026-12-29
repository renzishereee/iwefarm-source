import express from 'express';
import { authenticateToken, authorize } from '../middlewares/auth.js';
import {
  createBranchRating,
  listAdminBranchRatings,
  listBranchRatings,
  moderateBranchRating,
} from '../controllers/branchRating.controller.js';

const router = express.Router();
router.get('/branch/:branchId', listBranchRatings);
router.use(authenticateToken);
router.post('/', createBranchRating);
router.get('/admin', authorize(['admin']), listAdminBranchRatings);
router.patch('/:id/moderate', authorize(['admin']), moderateBranchRating);
export default router;
