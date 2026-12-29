import { Message } from '../models/Message.js'
import { User } from '../models/User.js'
import { Op } from 'sequelize'
import socketService from '../services/socketService.js'
import { Conversation, ConversationParticipant } from '../models/index.js'

const parsePositiveInt = (value) => {
  const number = Number(value)
  return Number.isInteger(number) && number > 0 ? number : null
}

const parsePagination = (query, defaultLimit = 20) => {
  const page = parsePositiveInt(query.page) ?? 1
  const limit = Math.min(parsePositiveInt(query.limit) ?? defaultLimit, 100)
  return { page, limit, offset: (page - 1) * limit }
}

export const messageController = {
  async createMessage(req, res) {
    try {
      const { to_user_id, content, attachments, conversation_id } = req.body
      const from_user_id = req.user.id
      const recipientUserId = parsePositiveInt(to_user_id)
      const conversationId = conversation_id ? parsePositiveInt(conversation_id) : null

      if (recipientUserId === null) {
        return res.status(400).json({
          success: false,
          message: 'Recipient user ID is invalid'
        })
      }

      if (!content && !attachments) {
        return res.status(400).json({
          success: false,
          message: 'Message content or attachments are required'
        })
      }

      const recipientUser = await User.findByPk(recipientUserId)
      if (!recipientUser) {
        return res.status(404).json({
          success: false,
          message: 'Recipient user not found'
        })
      }

      if (from_user_id === recipientUserId) {
        return res.status(400).json({
          success: false,
          message: 'Cannot send message to yourself'
        })
      }

      if (conversationId) {
        const [conversation, senderParticipant, recipientParticipant] = await Promise.all([
          Conversation.findByPk(conversationId),
          ConversationParticipant.findOne({
            where: { conversation_id: conversationId, user_id: from_user_id, left_at: null },
          }),
          ConversationParticipant.findOne({
            where: { conversation_id: conversationId, user_id: recipientUserId, left_at: null },
          }),
        ])
        if (!conversation || conversation.is_closed) {
          return res.status(409).json({ success: false, message: 'Hội thoại không còn khả dụng' })
        }
        if (!senderParticipant || !recipientParticipant) {
          return res.status(403).json({ success: false, message: 'Bạn không thuộc hội thoại này' })
        }
      }

      const message = await Message.create({
        from_user_id,
        to_user_id: recipientUserId,
        conversation_id: conversationId,
        content: content || null,
        attachments: attachments || null,
        is_read: false
      })

      const completeMessage = await Message.findByPk(message.id, {
        include: [
          {
            model: User,
            as: 'fromUser',
            attributes: ['id', 'full_name', 'avatar_url']
          },
          {
            model: User,
            as: 'toUser', 
            attributes: ['id', 'full_name', 'avatar_url']
          }
        ]
      })

      socketService.broadcastMessage(completeMessage, from_user_id, recipientUserId)

      res.status(201).json({
        success: true,
        message: 'Message sent successfully',
        data: completeMessage
      })
    } catch (error) {
      console.error('Create message error:', error)
      res.status(500).json({
        success: false,
        message: 'Failed to send message',
        error: 'Internal server error'
      })
    }
  },

  async getConversation(req, res) {
    try {
      const otherUserId = parsePositiveInt(req.params.otherUserId)
      const currentUserId = req.user.id
      const { page, limit, offset } = parsePagination(req.query)

      if (otherUserId === null) {
        return res.status(400).json({
          success: false,
          message: 'User ID is invalid'
        })
      }

      const otherUser = await User.findByPk(otherUserId)
      if (!otherUser) {
        return res.status(404).json({
          success: false,
          message: 'User not found'
        })
      }

      const { count, rows: messages } = await Message.findAndCountAll({
        where: {
          [Op.or]: [
            {
              from_user_id: currentUserId,
              to_user_id: otherUserId
            },
            {
              from_user_id: otherUserId,
              to_user_id: currentUserId
            }
          ]
        },
        include: [
          {
            model: User,
            as: 'fromUser',
            attributes: ['id', 'full_name', 'avatar_url']
          },
          {
            model: User,
            as: 'toUser',
            attributes: ['id', 'full_name', 'avatar_url']
          }
        ],
        order: [['id', 'DESC']],
        limit,
        offset
      })

      const totalPages = Math.ceil(count / limit)
      const hasNextPage = page < totalPages
      const hasPrevPage = page > 1

      res.json({
        success: true,
        data: {
          messages: messages.reverse(),
          pagination: {
            currentPage: page,
            totalPages,
            totalItems: count,
            itemsPerPage: limit,
            hasNextPage,
            hasPrevPage
          },
          otherUser: {
            id: otherUser.id,
            full_name: otherUser.full_name,
            avatar_url: otherUser.avatar_url,
            isOnline: socketService.isUserOnline(otherUserId)
          }
        }
      })
    } catch (error) {
      console.error('Get conversation error:', error)
      res.status(500).json({
        success: false,
        message: 'Failed to fetch conversation',
        error: 'Internal server error'
      })
    }
  },

  async getConversations(req, res) {
    try {
      const currentUserId = req.user.id
      const { page, limit } = parsePagination(req.query)

      const conversations = await Message.findAll({
        attributes: [
          'id',
          'from_user_id',
          'to_user_id',
          'content',
          'attachments',
          'is_read',
          'created_at'
        ],
        where: {
          [Op.or]: [
            { from_user_id: currentUserId },
            { to_user_id: currentUserId }
          ]
        },
        include: [
          {
            model: User,
            as: 'fromUser',
            attributes: ['id', 'full_name', 'avatar_url']
          },
          {
            model: User,
            as: 'toUser',
            attributes: ['id', 'full_name', 'avatar_url']
          }
        ],
        order: [['id', 'DESC']]
      })

      const conversationMap = new Map()
      
      conversations.forEach(message => {
        const otherUserId = message.from_user_id === currentUserId 
          ? message.to_user_id 
          : message.from_user_id
          
        if (!conversationMap.has(otherUserId)) {
          conversationMap.set(otherUserId, {
            otherUser: message.from_user_id === currentUserId 
              ? message.toUser 
              : message.fromUser,
            lastMessage: message,
            unreadCount: 0
          })
        }
      })

      for (const [otherUserId, conversation] of conversationMap) {
        const unreadCount = await Message.count({
          where: {
            from_user_id: otherUserId,
            to_user_id: currentUserId,
            is_read: false
          }
        })
        conversation.unreadCount = unreadCount
        conversation.otherUser.isOnline = socketService.isUserOnline(otherUserId)
      }

      const conversationsArray = Array.from(conversationMap.values())
      const startIndex = (page - 1) * limit
      const endIndex = startIndex + limit
      const paginatedConversations = conversationsArray.slice(startIndex, endIndex)

      res.json({
        success: true,
        data: {
          conversations: paginatedConversations,
          pagination: {
            currentPage: page,
            totalPages: Math.ceil(conversationsArray.length / limit),
            totalItems: conversationsArray.length,
            itemsPerPage: limit
          }
        }
      })
    } catch (error) {
      console.error('Get conversations error:', error)
      res.status(500).json({
        success: false,
        message: 'Failed to fetch conversations',
        error: 'Internal server error'
      })
    }
  },

  async getSupportContacts(req, res) {
    try {
      const currentUserId = req.user.id
      const contacts = await User.findAll({
        where: {
          id: { [Op.ne]: currentUserId },
          role: { [Op.in]: ['admin', 'provider', 'staff'] },
          is_active: true,
          is_deleted: false
        },
        attributes: ['id', 'full_name', 'email', 'phone', 'avatar_url', 'role'],
        order: [['id', 'ASC']],
        limit: 50
      })

      const rolePriority = { admin: 0, staff: 1, provider: 2 }
      contacts.sort((a, b) => {
        const aPriority = rolePriority[a.role] ?? 99
        const bPriority = rolePriority[b.role] ?? 99
        if (aPriority !== bPriority) return aPriority - bPriority
        return Number(a.id) - Number(b.id)
      })

      const normalizedContacts = contacts.slice(0, 20).map((user) => {
        const plain = user.toJSON()
        return {
          ...plain,
          contact_label: plain.role === 'provider' ? 'Nhà vườn' : plain.role === 'admin' ? 'Admin' : 'CSKH',
          isOnline: socketService.isUserOnline(plain.id)
        }
      })

      res.json({
        success: true,
        data: {
          contacts: normalizedContacts
        }
      })
    } catch (error) {
      console.error('Get support contacts error:', error)
      res.status(500).json({
        success: false,
        message: 'Failed to fetch support contacts',
        error: 'Internal server error'
      })
    }
  },

  async updateMessage(req, res) {
    try {
      const messageId = parsePositiveInt(req.params.messageId)
      const { content, attachments } = req.body
      const currentUserId = req.user.id

      if (messageId === null) {
        return res.status(400).json({
          success: false,
          message: 'Message ID is invalid'
        })
      }

      const message = await Message.findByPk(messageId)
      if (!message) {
        return res.status(404).json({
          success: false,
          message: 'Message not found'
        })
      }

      if (message.from_user_id !== currentUserId) {
        return res.status(403).json({
          success: false,
          message: 'You can only update your own messages'
        })
      }

      await message.update({
        content: content !== undefined ? content : message.content,
        attachments: attachments !== undefined ? attachments : message.attachments
      })

      const updatedMessage = await Message.findByPk(messageId, {
        include: [
          {
            model: User,
            as: 'fromUser',
            attributes: ['id', 'full_name', 'avatar_url']
          },
          {
            model: User,
            as: 'toUser',
            attributes: ['id', 'full_name', 'avatar_url']
          }
        ]
      })

      socketService.broadcastMessageUpdate(updatedMessage, message.from_user_id, message.to_user_id)

      res.json({
        success: true,
        message: 'Message updated successfully',
        data: updatedMessage
      })
    } catch (error) {
      console.error('Update message error:', error)
      res.status(500).json({
        success: false,
        message: 'Failed to update message',
        error: 'Internal server error'
      })
    }
  },

  async deleteMessage(req, res) {
    try {
      const messageId = parsePositiveInt(req.params.messageId)
      const currentUserId = req.user.id

      if (messageId === null) {
        return res.status(400).json({
          success: false,
          message: 'Message ID is invalid'
        })
      }

      const message = await Message.findByPk(messageId)
      if (!message) {
        return res.status(404).json({
          success: false,
          message: 'Message not found'
        })
      }

      if (message.from_user_id !== currentUserId) {
        return res.status(403).json({
          success: false,
          message: 'You can only delete your own messages'
        })
      }

      const from_user_id = message.from_user_id
      const to_user_id = message.to_user_id

      await message.destroy()

      socketService.broadcastMessageDeletion(messageId, from_user_id, to_user_id)

      res.json({
        success: true,
        message: 'Message deleted successfully'
      })
    } catch (error) {
      console.error('Delete message error:', error)
      res.status(500).json({
        success: false,
        message: 'Failed to delete message',
        error: 'Internal server error'
      })
    }
  },

  async markAsRead(req, res) {
    try {
      const otherUserId = parsePositiveInt(req.params.otherUserId)
      const currentUserId = req.user.id

      if (otherUserId === null) {
        return res.status(400).json({
          success: false,
          message: 'User ID is invalid'
        })
      }

      const [updatedCount] = await Message.update(
        { is_read: true },
        {
          where: {
            from_user_id: otherUserId,
            to_user_id: currentUserId,
            is_read: false
          }
        }
      )

      res.json({
        success: true,
        message: `Marked ${updatedCount} messages as read`
      })
    } catch (error) {
      console.error('Mark as read error:', error)
      res.status(500).json({
        success: false,
        message: 'Failed to mark messages as read',
        error: 'Internal server error'
      })
    }
  },

  async searchMessages(req, res) {
    try {
      const { query, otherUserId } = req.query
      const currentUserId = req.user.id
      const { page, limit, offset } = parsePagination(req.query)
      const parsedOtherUserId = otherUserId ? parsePositiveInt(otherUserId) : null

      if (otherUserId && parsedOtherUserId === null) {
        return res.status(400).json({
          success: false,
          message: 'User ID is invalid'
        })
      }

      if (!query) {
        return res.status(400).json({
          success: false,
          message: 'Search query is required'
        })
      }

      let whereCondition = {
        content: {
          [Op.like]: `%${query}%`
        },
        [Op.or]: [
          { from_user_id: currentUserId },
          { to_user_id: currentUserId }
        ]
      }

      if (parsedOtherUserId) {
        whereCondition = {
          ...whereCondition,
          [Op.or]: [
            {
              from_user_id: currentUserId,
              to_user_id: parsedOtherUserId
            },
            {
              from_user_id: parsedOtherUserId,
              to_user_id: currentUserId
            }
          ]
        }
      }

      const { count, rows: messages } = await Message.findAndCountAll({
        where: whereCondition,
        include: [
          {
            model: User,
            as: 'fromUser',
            attributes: ['id', 'full_name', 'avatar_url']
          },
          {
            model: User,
            as: 'toUser',
            attributes: ['id', 'full_name', 'avatar_url']
          }
        ],
        order: [['created_at', 'DESC']],
        limit,
        offset
      })

      res.json({
        success: true,
        data: {
          messages,
          pagination: {
            currentPage: page,
            totalPages: Math.ceil(count / limit),
            totalItems: count,
            itemsPerPage: limit
          }
        }
      })
    } catch (error) {
      console.error('Search messages error:', error)
      res.status(500).json({
        success: false,
        message: 'Failed to search messages',
        error: 'Internal server error'
      })
    }
  },

  async getOnlineUsers(req, res) {
    try {
      const onlineUserIds = socketService.getOnlineUsers()
      
      const onlineUsers = await User.findAll({
        where: {
          id: {
            [Op.in]: onlineUserIds
          }
        },
        attributes: ['id', 'full_name', 'avatar_url']
      })

      res.json({
        success: true,
        data: {
          onlineUsers,
          count: onlineUsers.length
        }
      })
    } catch (error) {
      console.error('Get online users error:', error)
      res.status(500).json({
        success: false,
        message: 'Failed to fetch online users',
        error: 'Internal server error'
      })
    }
  }
}
