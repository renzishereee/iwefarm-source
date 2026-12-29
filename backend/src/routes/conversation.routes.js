import express from 'express';
import { authenticateToken } from '../middlewares/auth.js';
import {
  createConversation,
  getConversation,
  listConversations,
  markConversationRead,
} from '../controllers/conversation.controller.js';

const router = express.Router();
router.use(authenticateToken);
router.get('/', listConversations);
router.post('/', createConversation);
router.get('/:id', getConversation);
router.post('/:id/read', markConversationRead);
export default router;
