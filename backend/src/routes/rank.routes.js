import express from 'express'
import {
  getRanks,
  getRankById,
  createRank,
  updateRank,
  deleteRank
} from '../controllers/rank.controller.js'
import { authenticateToken, authorize } from '../middlewares/auth.js'

const router = express.Router()

router.get('/', getRanks)
router.get('/:id', getRankById)

router.use(authenticateToken);

router.post('/', authorize(['admin']), createRank)
router.put('/:id', authorize(['admin']), updateRank)
router.delete('/:id', authorize(['admin']), deleteRank)

export default router
