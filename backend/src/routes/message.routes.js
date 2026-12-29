import express from 'express'
import { messageController } from '../controllers/message.controller.js'
import { authenticateToken } from '../middlewares/auth.js'
import { validateMessage, validateMessageUpdate } from '../middlewares/messageValidation.js'
import { messageLimiter } from '../middlewares/rateLimiter.js'

const router = express.Router()

router.use(authenticateToken)
router.use(messageLimiter)

router.post('/', validateMessage, messageController.createMessage)

router.get('/conversations', messageController.getConversations)

router.get('/support-contacts', messageController.getSupportContacts)

router.get('/conversation/:otherUserId', messageController.getConversation)

router.put('/:messageId', validateMessageUpdate, messageController.updateMessage)

router.delete('/:messageId', messageController.deleteMessage)

router.put('/read/:otherUserId', messageController.markAsRead)

router.get('/search', messageController.searchMessages)

router.get('/online-users', messageController.getOnlineUsers)

export default router
