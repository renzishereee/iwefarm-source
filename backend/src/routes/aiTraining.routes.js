import express from 'express'
import { authenticateToken } from '../middlewares/auth.js'
import { authorize } from '../middlewares/auth.js'
import {
  getAITrainings,
  getAITrainingById,
  createAITraining,
  updateAITraining,
  deleteAITraining,
} from '../controllers/aiTraining.controller.js'

const router = express.Router()

router.get('/', authenticateToken, authorize(['admin']), getAITrainings)
router.get('/:id', authenticateToken, authorize(['admin']), getAITrainingById)
router.post('/', authenticateToken, authorize(['admin']), createAITraining)
router.put('/:id', authenticateToken, authorize(['admin']), updateAITraining)
router.delete('/:id', authenticateToken, authorize(['admin']), deleteAITraining)

export default router
