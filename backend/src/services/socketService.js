import { Server } from 'socket.io'
import jwt from 'jsonwebtoken'
import { User } from '../models/User.js'
import tradingFloorSocket from './tradingFloorSocket.js'
const { Message } = await import('../models/Message.js')
const { Branch, BranchMember, Conversation, ConversationParticipant } = await import('../models/index.js')
const { Op } = await import('sequelize')

const canAccessContextConversation = async (user, conversation, participant = null) => {
  if (!conversation || conversation.is_closed) return false
  if (user.role === 'admin' || participant) return true
  if (!conversation.branch_id || conversation.type === 'support' ||
      !['staff', 'manager'].includes(user.role)) return false
  const [membership, managedBranch] = await Promise.all([
    BranchMember.findOne({
      where: { branch_id: conversation.branch_id, user_id: user.id, is_active: true },
      attributes: ['id']
    }),
    Branch.findOne({
      where: { id: conversation.branch_id, manager_id: user.id },
      attributes: ['id']
    })
  ])
  return Boolean(membership || managedBranch)
}

class SocketService {
  constructor() {
    this.io = null
    this.connectedUsers = new Map()
    this.userSockets = new Map()
  }

  initialize(server) {
    this.io = new Server(server, {
      cors: {
        origin: process.env.CLIENT_URL || "*",
        methods: ["GET", "POST"],
        allowedHeaders: ["Content-Type", "Authorization"],
        credentials: true
      },
      allowEIO3: true,
      transports: ['websocket', 'polling']
    })

    this.io.use(async (socket, next) => {
      try {
        const token = socket.handshake.auth.token || socket.handshake.headers.authorization?.replace('Bearer ', '')
        
        if (!token) {
          return next(new Error('Authentication error: No token provided'))
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET)
        const userId = decoded.userId || decoded.id
        const user = await User.findByPk(userId)
        
        if (!user) {
          return next(new Error('Authentication error: User not found'))
        }

        socket.userId = user.id
        socket.user = user
        next()
      } catch (error) {
        next(new Error('Authentication error: Invalid token'))
      }
    })

    this.io.on('connection', (socket) => {
      this.handleConnection(socket)
    })

    try {
      tradingFloorSocket(this.io)
    } catch (err) {
      console.error('Error initializing tradingFloorSocket:', err)
    }

    console.log('Socket.IO server initialized')
  }

  handleConnection(socket) {
    const userId = socket.userId
    const user = socket.user

    this.connectedUsers.set(userId, socket.id)
    this.userSockets.set(socket.id, { userId, user })

    console.log(`User ${user.full_name} (ID: ${userId}) connected with socket ${socket.id}`)

    socket.join(`user_${userId}`)

    socket.broadcast.emit('userOnline', {
      userId: userId,
      user: {
        id: user.id,
        full_name: user.full_name,
        avatar_url: user.avatar_url
      }
    })

    this.broadcastOnlineStatusUpdate(userId, true)

    socket.on('joinConversation', (data) => {
      const { otherUserId } = data
      const conversationRoom = this.getConversationRoom(userId, otherUserId)
      socket.join(conversationRoom)
      console.log(`User ${userId} joined conversation room: ${conversationRoom}`)
    })

    socket.on('joinConversationById', async (data) => {
      try {
        const conversationId = Number(data?.conversationId)
        if (!Number.isInteger(conversationId) || conversationId <= 0) {
          return socket.emit('conversationError', { success: false, message: 'Conversation ID is invalid' })
        }
        const [conversation, participant] = await Promise.all([
          Conversation.findByPk(conversationId),
          ConversationParticipant.findOne({
            where: { conversation_id: conversationId, user_id: userId, left_at: null }
          })
        ])
        if (!await canAccessContextConversation(user, conversation, participant)) {
          return socket.emit('conversationError', { success: false, message: 'You are not a participant' })
        }
        socket.join(`conversation_id_${conversationId}`)
        socket.emit('conversationJoined', { success: true, conversationId })
      } catch (error) {
        console.error('joinConversationById error:', error)
        socket.emit('conversationError', { success: false, message: 'Could not join conversation' })
      }
    })

    socket.on('leaveConversationById', (data) => {
      const conversationId = Number(data?.conversationId)
      if (Number.isInteger(conversationId) && conversationId > 0) {
        socket.leave(`conversation_id_${conversationId}`)
      }
    })

    socket.on('leaveConversation', (data) => {
      const { otherUserId } = data
      const conversationRoom = this.getConversationRoom(userId, otherUserId)
      socket.leave(conversationRoom)
      console.log(`User ${userId} left conversation room: ${conversationRoom}`)
    })

    socket.on('typing', (data) => {
      const { otherUserId, isTyping } = data
      const conversationRoom = this.getConversationRoom(userId, otherUserId)
      socket.to(conversationRoom).emit('userTyping', {
        userId: userId,
        user: {
          id: user.id,
          full_name: user.full_name
        },
        isTyping
      })
    })

    socket.on('markAsRead', (data) => {
      const { messageId, otherUserId } = data
      const conversationRoom = this.getConversationRoom(userId, otherUserId)
      socket.to(conversationRoom).emit('messageRead', {
        messageId,
        readBy: userId
      })
    })

    socket.on('getConversationList', async (callback) => {
      try {
        const conversations = await Message.findAll({
          where: {
            [Op.or]: [
              { from_user_id: userId },
              { to_user_id: userId }
            ]
          },
          include: [
            {
              model: User,
              as: 'fromUser',
              attributes: ['id', 'full_name', 'avatar_url', 'phone']
            },
            {
              model: User,
              as: 'toUser',
              attributes: ['id', 'full_name', 'avatar_url', 'phone']
            }
          ],
          order: [['created_at', 'DESC']],
          limit: 100
        })

        const conversationMap = new Map()

        for (const message of conversations) {
          const otherUser = message.from_user_id === userId ? message.toUser : message.fromUser
          const otherUserId = otherUser.id
          
          if (!conversationMap.has(otherUserId)) {
            conversationMap.set(otherUserId, {
              user: otherUser,
              lastMessage: message,
              unreadCount: 0,
              isOnline: this.isUserOnline(otherUserId)
            })
          }
          
          if (message.to_user_id === userId && !message.is_read) {
            conversationMap.get(otherUserId).unreadCount++
          }
        }

        const conversationList = Array.from(conversationMap.values())
          .sort((a, b) => new Date(b.lastMessage.created_at) - new Date(a.lastMessage.created_at))

        if (callback) {
          callback({
            success: true,
            conversations: conversationList
          })
        } else {
          socket.emit('conversationList', {
            success: true,
            conversations: conversationList
          })
        }

      } catch (error) {
        console.error('Error getting conversation list:', error)
        const errorResponse = {
          success: false,
          error: 'Failed to get conversation list'
        }
        
        if (callback) {
          callback(errorResponse)
        } else {
          socket.emit('conversationList', errorResponse)
        }
      }
    })

    socket.on('sendMessage', async (data) => {
      try {
        const { to_user_id, content, attachments } = data
        const from_user_id = userId

        const { Message } = await import('../models/Message.js')

        if (!to_user_id) {
          socket.emit('messageError', {
            success: false,
            message: 'Recipient user ID is required'
          })
          return
        }

        if (!content && !attachments) {
          socket.emit('messageError', {
            success: false,
            message: 'Message content or attachments are required'
          })
          return
        }

        const recipientUser = await User.findByPk(to_user_id)
        if (!recipientUser) {
          socket.emit('messageError', {
            success: false,
            message: 'Recipient user not found'
          })
          return
        }

        if (from_user_id === parseInt(to_user_id)) {
          socket.emit('messageError', {
            success: false,
            message: 'Cannot send message to yourself'
          })
          return
        }

        const message = await Message.create({
          from_user_id,
          to_user_id,
          content: content || null,
          attachments: attachments || null,
          is_read: false,
          created_at: new Date(),
          updated_at: new Date()
        })

        const completeMessage = await Message.findByPk(message.id, {
          include: [
            {
              model: User,
              as: 'fromUser',
              attributes: ['id', 'full_name', 'avatar_url', 'phone']
            },
            {
              model: User,
              as: 'toUser',
              attributes: ['id', 'full_name', 'avatar_url', 'phone']
            }
          ]
        })

        this.broadcastMessage(completeMessage, from_user_id, to_user_id)

        socket.emit('messageSent', {
          success: true,
          message: completeMessage
        })

      } catch (error) {
        console.error('Error sending message:', error)
        socket.emit('messageError', {
          success: false,
          message: 'Failed to send message'
        })
      }
    })

    socket.on('sendConversationMessage', async (data) => {
      try {
        const conversationId = Number(data?.conversation_id)
        const content = typeof data?.content === 'string' ? data.content.trim() : ''
        const attachments = data?.attachments || null
        if (!Number.isInteger(conversationId) || conversationId <= 0 || (!content && !attachments)) {
          return socket.emit('messageError', { success: false, message: 'Conversation and message content are required' })
        }
        const conversation = await Conversation.findByPk(conversationId)
        const participant = await ConversationParticipant.findOne({
          where: { conversation_id: conversationId, user_id: userId, left_at: null }
        })
        if (!await canAccessContextConversation(user, conversation, participant)) {
          return socket.emit('messageError', { success: false, message: 'Conversation is unavailable' })
        }
        const message = await Message.create({
          from_user_id: userId,
          to_user_id: null,
          conversation_id: conversationId,
          content: content || null,
          attachments,
          is_read: false,
          created_at: new Date(),
          updated_at: new Date()
        })
        const completeMessage = await Message.findByPk(message.id, {
          include: [{ model: User, as: 'fromUser', attributes: ['id', 'full_name', 'avatar_url'] }]
        })
        await conversation.update({ updated_at: new Date() })
        const members = await ConversationParticipant.findAll({
          where: { conversation_id: conversationId, left_at: null },
          attributes: ['user_id'],
          raw: true
        })
        let messageAudience = this.io.to(`conversation_id_${conversationId}`)
        for (const member of members) {
          messageAudience = messageAudience.to(`user_${member.user_id}`)
        }
        messageAudience.emit('newConversationMessage', {
          success: true,
          conversationId,
          message: completeMessage
        })
        Promise.all(members
          .filter((member) => Number(member.user_id) !== Number(userId))
          .map(async (member) => {
            const [{ sendAndPersistToUser }, { NotificationService }] = await Promise.all([
              import('../helpers/notificationHelper.js'),
              import('./NotificationService.js')
            ])
            const template = NotificationService.createNotificationTemplate('OTHER', {
              title: `💬 ${user.full_name || 'Tin nhắn mới'}`,
              body: content || 'Bạn nhận được một tệp đính kèm.',
              type: conversation.type === 'booking' ? 'BOOKING_CHAT' : 'CHAT_MESSAGE',
              data: {
                type: conversation.type === 'booking' ? 'BOOKING_CHAT' : 'CHAT_MESSAGE',
                conversationId,
                bookingId: conversation.booking_id,
                branchId: conversation.branch_id,
                action_url: 'iwefarm://messages'
              }
            })
            return sendAndPersistToUser(member.user_id, template)
          }))
          .catch((error) => console.error('Conversation push notification failed:', error))
        socket.emit('conversationMessageSent', { success: true, conversationId, message: completeMessage })
      } catch (error) {
        console.error('sendConversationMessage error:', error)
        socket.emit('messageError', { success: false, message: 'Failed to send conversation message' })
      }
    })

    socket.on('getConversationMessagesById', async (data) => {
      try {
        const conversationId = Number(data?.conversationId)
        const page = Math.max(1, Number(data?.page) || 1)
        const limit = Math.min(100, Math.max(1, Number(data?.limit) || 50))
        const [conversation, participant] = await Promise.all([
          Conversation.findByPk(conversationId),
          ConversationParticipant.findOne({
            where: { conversation_id: conversationId, user_id: userId, left_at: null }
          })
        ])
        if (!await canAccessContextConversation(user, conversation, participant)) {
          return socket.emit('conversationMessagesError', { success: false, message: 'You are not a participant' })
        }
        const result = await Message.findAndCountAll({
          where: { conversation_id: conversationId },
          include: [{ model: User, as: 'fromUser', attributes: ['id', 'full_name', 'avatar_url'] }],
          order: [['id', 'DESC']],
          limit,
          offset: (page - 1) * limit
        })
        if (participant) await participant.update({ last_read_at: new Date() })
        socket.emit('conversationMessagesById', {
          success: true,
          conversationId,
          messages: result.rows.reverse(),
          pagination: {
            currentPage: page,
            totalPages: Math.ceil(result.count / limit),
            totalMessages: result.count
          }
        })
      } catch (error) {
        console.error('getConversationMessagesById error:', error)
        socket.emit('conversationMessagesError', { success: false, message: 'Failed to get conversation messages' })
      }
    })

    socket.on('updateMessage', async (data) => {
      try {
        const { messageId, content, attachments } = data
        const from_user_id = userId

        const { Message } = await import('../models/Message.js')

        if (!messageId) {
          socket.emit('messageError', {
            success: false,
            message: 'Message ID is required'
          })
          return
        }

        const message = await Message.findByPk(messageId, {
          include: [
            {
              model: User,
              as: 'fromUser',
              attributes: ['id', 'full_name', 'avatar_url', 'phone']
            },
            {
              model: User,
              as: 'toUser',
              attributes: ['id', 'full_name', 'avatar_url', 'phone']
            }
          ]
        })

        if (!message) {
          socket.emit('messageError', {
            success: false,
            message: 'Message not found'
          })
          return
        }

        if (message.from_user_id !== from_user_id) {
          socket.emit('messageError', {
            success: false,
            message: 'You can only edit your own messages'
          })
          return
        }

        await message.update({
          content: content !== undefined ? content : message.content,
          attachments: attachments !== undefined ? attachments : message.attachments,
          updated_at: new Date()
        })

        await message.reload()

        this.broadcastMessageUpdate(message, message.from_user_id, message.to_user_id)

        socket.emit('messageUpdated', {
          success: true,
          message: message
        })

      } catch (error) {
        console.error('Error updating message:', error)
        socket.emit('messageError', {
          success: false,
          message: 'Failed to update message'
        })
      }
    })

    socket.on('deleteMessage', async (data) => {
      try {
        const { messageId } = data
        const from_user_id = userId

        const { Message } = await import('../models/Message.js')

        if (!messageId) {
          socket.emit('messageError', {
            success: false,
            message: 'Message ID is required'
          })
          return
        }

        const message = await Message.findByPk(messageId)

        if (!message) {
          socket.emit('messageError', {
            success: false,
            message: 'Message not found'
          })
          return
        }

        if (message.from_user_id !== from_user_id) {
          socket.emit('messageError', {
            success: false,
            message: 'You can only delete your own messages'
          })
          return
        }

        const to_user_id = message.to_user_id

        await message.destroy()

        this.broadcastMessageDeletion(messageId, from_user_id, to_user_id)

        socket.emit('messageDeleted', {
          success: true,
          messageId: messageId
        })

      } catch (error) {
        console.error('Error deleting message:', error)
        socket.emit('messageError', {
          success: false,
          message: 'Failed to delete message'
        })
      }
    })

    socket.on('getConversationMessages', async (data) => {
      try {
        const { otherUserId, page = 1, limit = 50 } = data
        const currentUserId = userId

        if (!otherUserId) {
          socket.emit('conversationMessagesError', {
            success: false,
            message: 'Other user ID is required'
          })
          return
        }

        const otherUser = await User.findByPk(otherUserId)
        if (!otherUser) {
          socket.emit('conversationMessagesError', {
            success: false,
            message: 'User not found'
          })
          return
        }

        const offset = (page - 1) * limit

        const messages = await Message.findAndCountAll({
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
              attributes: ['id', 'full_name', 'avatar_url', 'phone']
            },
            {
              model: User,
              as: 'toUser',
              attributes: ['id', 'full_name', 'avatar_url', 'phone']
            }
          ],
          order: [['id', 'DESC']],
          limit: parseInt(limit),
          offset: offset
        })

        socket.emit('conversationMessages', {
          success: true,
          messages: messages.rows.reverse(),
          pagination: {
            currentPage: parseInt(page),
            totalPages: Math.ceil(messages.count / limit),
            totalMessages: messages.count,
            hasMore: offset + messages.rows.length < messages.count
          },
          otherUser: {
            id: otherUser.id,
            full_name: otherUser.full_name,
            avatar_url: otherUser.avatar_url,
            phone: otherUser.phone,
            isOnline: this.isUserOnline(otherUserId)
          }
        })

      } catch (error) {
        console.error('Error getting conversation messages:', error)
        socket.emit('conversationMessagesError', {
          success: false,
          message: 'Failed to get conversation messages'
        })
      }
    })

    socket.on('markMessagesAsRead', async (data) => {
      try {
        const { otherUserId, messageIds } = data
        const currentUserId = userId

        const { Message } = await import('../models/Message.js')

        if (!otherUserId) {
          socket.emit('markMessagesError', {
            success: false,
            message: 'Other user ID is required'
          })
          return
        }

        let whereCondition = {
          from_user_id: otherUserId,
          to_user_id: currentUserId,
          is_read: false
        }

        if (messageIds && Array.isArray(messageIds) && messageIds.length > 0) {
          whereCondition.id = {
            [Op.in]: messageIds
          }
        }

        const messagesToUpdate = await Message.findAll({
          where: whereCondition,
          attributes: ['id']
        })

        if (messagesToUpdate.length === 0) {
          socket.emit('messagesMarkedAsRead', {
            success: true,
            updatedCount: 0,
            otherUserId: otherUserId,
            message: 'No unread messages found'
          })
          return
        }

        const [updatedCount] = await Message.update(
          { 
            is_read: true,
            read_at: new Date()
          },
          {
            where: whereCondition
          }
        )

        const updatedMessages = await Message.findAll({
          where: {
            ...whereCondition,
            is_read: true
          },
          include: [
            {
              model: User,
              as: 'fromUser',
              attributes: ['id', 'full_name', 'avatar_url', 'phone']
            },
            {
              model: User,
              as: 'toUser',
              attributes: ['id', 'full_name', 'avatar_url', 'phone']
            }
          ]
        })

        const conversationRoom = this.getConversationRoom(currentUserId, otherUserId)
        this.io.to(conversationRoom).emit('messagesMarkedAsRead', {
          success: true,
          readBy: currentUserId,
          otherUserId: otherUserId,
          updatedCount: updatedCount,
          messages: updatedMessages
        })

        this.broadcastConversationUpdate([currentUserId, otherUserId])

        socket.emit('messagesMarkedAsRead', {
          success: true,
          updatedCount: updatedCount,
          otherUserId: otherUserId
        })

      } catch (error) {
        console.error('Error marking messages as read:', error)
        socket.emit('markMessagesError', {
          success: false,
          message: 'Failed to mark messages as read'
        })
      }
    })

    socket.on('disconnect', () => {
      this.handleDisconnect(socket)
    })
  }

  handleDisconnect(socket) {
    const userInfo = this.userSockets.get(socket.id)
    
    if (userInfo) {
      const { userId, user } = userInfo
      
      this.connectedUsers.delete(userId)
      this.userSockets.delete(socket.id)

      console.log(`User ${user.full_name} (ID: ${userId}) disconnected`)

      socket.broadcast.emit('userOffline', {
        userId: userId
      })

      this.broadcastOnlineStatusUpdate(userId, false)
    }
  }

  getConversationRoom(userId1, userId2) {
    const sortedIds = [userId1, userId2].sort((a, b) => a - b)
    return `conversation_${sortedIds[0]}_${sortedIds[1]}`
  }

  broadcastMessage(message, fromUserId, toUserId) {
    const conversationRoom = this.getConversationRoom(fromUserId, toUserId)
    
    this.io.to(conversationRoom).emit('newMessage', {
      message,
      event: 'message_created'
    })

    this.io.to(`user_${toUserId}`).emit('newMessage', {
      message,
      event: 'message_created'
    })

    this.broadcastConversationUpdate([fromUserId, toUserId])
  }

  broadcastMessageUpdate(message, fromUserId, toUserId) {
    const conversationRoom = this.getConversationRoom(fromUserId, toUserId)
    
    this.io.to(conversationRoom).emit('messageUpdated', {
      message,
      event: 'message_updated'
    })

    this.broadcastConversationUpdate([fromUserId, toUserId])
  }

  broadcastMessageDeletion(messageId, fromUserId, toUserId) {
    const conversationRoom = this.getConversationRoom(fromUserId, toUserId)
    
    this.io.to(conversationRoom).emit('messageDeleted', {
      messageId,
      event: 'message_deleted'
    })

    this.broadcastConversationUpdate([fromUserId, toUserId])
  }

  async broadcastConversationUpdate(userIds) {
    for (const userId of userIds) {
      if (this.isUserOnline(userId)) {
        this.io.to(`user_${userId}`).emit('conversationListUpdate', {
          event: 'conversation_updated',
          userId: userId
        })
      }
    }
  }

  isUserOnline(userId) {
    return this.connectedUsers.has(userId)
  }

  getOnlineUsers() {
    return Array.from(this.connectedUsers.keys())
  }

  sendNotificationToUser(userId, notification) {
    this.io.to(`user_${userId}`).emit('notification', notification)
  }

  broadcastOnlineStatusUpdate(userId, isOnline) {
    this.io.emit('userStatusUpdate', {
      userId: userId,
      isOnline: isOnline,
      event: 'user_status_changed'
    })
  }
}

const socketService = new SocketService()

export default socketService
