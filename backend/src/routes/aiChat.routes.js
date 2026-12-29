import express from 'express'
import {
  sendAIChatMessage,
  getAIChatSessionMessages,
} from '../controllers/aiChat.controller.js'
import { authenticateToken } from '../middlewares/auth.js'
import { aiChatLimiter } from '../middlewares/rateLimiter.js'

const router = express.Router()

router.post('/message', authenticateToken, aiChatLimiter, sendAIChatMessage)
router.get('/sessions/:id/messages', authenticateToken, aiChatLimiter, getAIChatSessionMessages)

export default router
