import jwt from 'jsonwebtoken'
import { Op } from 'sequelize'
import { AIChatSession, AIChatMessage, User } from '../models/index.js'
import { OpenAIService } from '../services/OpenAIService.js'
import { AIChatContextService } from '../services/AIChatContextService.js'

const rateLimitStore = new Map()
const MAX_MESSAGES_PER_MINUTE = Number(process.env.AI_CHAT_RATE_LIMIT_PER_MINUTE || 20)

const parsePositiveInt = (value, fallback = null) => {
  const number = Number(value)
  return Number.isInteger(number) && number > 0 ? number : fallback
}

const getBearerToken = (req) => {
  const authHeader = req.header('Authorization')
  if (!authHeader) return null
  return authHeader.startsWith('Bearer ') ? authHeader.replace('Bearer ', '') : authHeader
}

const getOptionalUser = async (req) => {
  const token = getBearerToken(req)
  if (!token) return null

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET)
    const userId = parsePositiveInt(decoded?.id)
    if (!userId) return null

    return await User.findOne({
      where: { id: userId, is_active: true },
      attributes: ['id', 'full_name', 'email', 'phone', 'role'],
      raw: true,
    })
  } catch (error) {
    console.warn('AI chat optional auth ignored:', error.message)
    return null
  }
}

const checkRateLimit = (key) => {
  const now = Date.now()
  const windowStart = now - 60000
  const bucket = (rateLimitStore.get(key) || []).filter((timestamp) => timestamp > windowStart)

  if (bucket.length >= MAX_MESSAGES_PER_MINUTE) return false

  bucket.push(now)
  rateLimitStore.set(key, bucket)
  return true
}

const getClientSource = (source) => {
  if (['app', 'web', 'admin'].includes(source)) return source
  return 'unknown'
}

const createSessionTitle = (message) => {
  const compact = String(message || '').replace(/\s+/g, ' ').trim()
  return compact ? compact.slice(0, 80) : 'Chatbot iWE FARM'
}

export const sendAIChatMessage = async (req, res) => {
  try {
    if (process.env.AI_CHAT_ENABLED === 'false') {
      return res.status(503).json({
        success: false,
        message: 'Chatbot hiện đang tắt.',
      })
    }

    const message = String(req.body?.message || '').trim()
    const rawSessionId = req.body?.session_id || req.body?.sessionId || null
    const sessionId = parsePositiveInt(rawSessionId)
    const source = getClientSource(req.body?.source)

    if (!message) {
      return res.status(400).json({ success: false, message: 'Thiếu nội dung tin nhắn' })
    }

    if (message.length > 4000) {
      return res.status(400).json({ success: false, message: 'Tin nhắn quá dài' })
    }

    if (rawSessionId && !sessionId) {
      return res.status(400).json({ success: false, message: 'session_id không hợp lệ' })
    }

    const user = await getOptionalUser(req)
    const rateLimitKey = user?.id ? `user:${user.id}` : `ip:${req.ip}`

    if (!checkRateLimit(rateLimitKey)) {
      return res.status(429).json({ success: false, message: 'Bạn gửi quá nhanh, vui lòng thử lại sau.' })
    }

    let session = null

    if (sessionId) {
      session = await AIChatSession.findOne({
        where: {
          id: sessionId,
          [Op.or]: [
            { user_id: user?.id || null },
            { user_id: null },
          ],
        },
      })
    }

    if (!session) {
      session = await AIChatSession.create({
        user_id: user?.id || null,
        title: createSessionTitle(message),
        source,
        metadata: {
          ip: req.ip,
          user_agent: req.get('user-agent') || null,
        },
      })
    }

    await AIChatMessage.create({
      session_id: session.id,
      user_id: user?.id || null,
      role: 'user',
      content: message,
      metadata: { source },
    })

    const history = await AIChatMessage.findAll({
      where: { session_id: session.id },
      attributes: ['role', 'content', 'created_at'],
      order: [['created_at', 'DESC']],
      limit: 10,
      raw: true,
    })

    const context = await AIChatContextService.buildContext({ user, message })
    const aiResult = await OpenAIService.createChatCompletion({
      messages: history.reverse(),
      context,
      user,
    })

    const assistantMessage = await AIChatMessage.create({
      session_id: session.id,
      user_id: user?.id || null,
      role: 'assistant',
      content: aiResult.content,
      model: aiResult.model,
      usage: aiResult.usage,
      metadata: { source },
    })

    await session.update({ updated_at: new Date() })

    return res.json({
      success: true,
      data: {
        session_id: session.id,
        message: {
          id: assistantMessage.id,
          role: 'assistant',
          content: assistantMessage.content,
          created_at: assistantMessage.created_at,
        },
        model: aiResult.model,
        usage: aiResult.usage,
      },
    })
  } catch (error) {
    console.error('AI chat error:', error)
    const errorMessage = String(error.message || '')

    if (errorMessage.includes('OPENAI_API_KEY')) {
      return res.status(500).json({
        success: false,
        message: 'Chatbot chưa được cấu hình AI API key.',
      })
    }

    if (
      errorMessage.includes('model_not_found') ||
      errorMessage.includes('does not exist') ||
      errorMessage.includes('invalid_model')
    ) {
      return res.status(502).json({
        success: false,
        message: 'Model AI không hợp lệ hoặc chưa được cấp quyền. Vui lòng kiểm tra OPENAI_MODEL trong be/.env.',
      })
    }

    if (errorMessage.includes('insufficient_quota')) {
      return res.status(502).json({
        success: false,
        message: 'Tài khoản AI hiện không đủ quota hoặc chưa bật billing. Vui lòng kiểm tra API key/billing rồi thử lại.',
      })
    }

    if (errorMessage.includes('AI API error 429')) {
      return res.status(502).json({
        success: false,
        message: 'AI provider đang giới hạn request. Vui lòng thử lại sau hoặc kiểm tra quota API key.',
      })
    }

    return res.status(500).json({
      success: false,
      message: 'Lỗi server khi xử lý chatbot',
    })
  }
}

export const getAIChatSessionMessages = async (req, res) => {
  try {
    const user = await getOptionalUser(req)
    const sessionId = parsePositiveInt(req.params.id)
    if (!sessionId) {
      return res.status(400).json({ success: false, message: 'ID phiên chat không hợp lệ' })
    }

    const session = await AIChatSession.findOne({
      where: {
        id: sessionId,
        [Op.or]: [
          { user_id: user?.id || null },
          { user_id: null },
        ],
      },
    })

    if (!session) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy phiên chat' })
    }

    const messages = await AIChatMessage.findAll({
      where: { session_id: session.id },
      attributes: ['id', 'role', 'content', 'created_at'],
      order: [['created_at', 'ASC']],
    })

    return res.json({
      success: true,
      data: {
        session,
        messages,
      },
    })
  } catch (error) {
    console.error('Get AI chat session error:', error)
    return res.status(500).json({ success: false, message: 'Lỗi server khi lấy phiên chat' })
  }
}
