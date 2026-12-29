import rateLimit from 'express-rate-limit'

const ONE_MIN = 60 * 1000
const FIFTEEN_MIN = 15 * 60 * 1000

const standardResponse = (res, retryAfterSeconds) => {
  res.status(429).json({
    success: false,
    message: 'Quá nhiều yêu cầu, vui lòng thử lại sau.',
    retryAfter: retryAfterSeconds,
  })
}

export const globalLimiter = rateLimit({
  windowMs: ONE_MIN,
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => standardResponse(res, Math.ceil(ONE_MIN / 1000)),
})

export const authLimiter = rateLimit({
  windowMs: ONE_MIN,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => standardResponse(res, Math.ceil(ONE_MIN / 1000)),
  skip: (req) => req.method === 'GET',
})

export const loginLimiter = rateLimit({
  windowMs: ONE_MIN,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => standardResponse(res, Math.ceil(ONE_MIN / 1000)),
})

export const registerLimiter = rateLimit({
  windowMs: ONE_MIN,
  max: parseInt(process.env.REGISTER_RATE_LIMIT_PER_MINUTE || '20'),
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => standardResponse(res, Math.ceil(ONE_MIN / 1000)),
})

export const otpLimiter = rateLimit({
  windowMs: ONE_MIN,
  max: 3,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => standardResponse(res, Math.ceil(ONE_MIN / 1000)),
})

export const orderLimiter = rateLimit({
  windowMs: ONE_MIN,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => standardResponse(res, Math.ceil(ONE_MIN / 1000)),
})

export const messageLimiter = rateLimit({
  windowMs: ONE_MIN,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => standardResponse(res, Math.ceil(ONE_MIN / 1000)),
})

export const paymentLimiter = rateLimit({
  windowMs: ONE_MIN,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => standardResponse(res, Math.ceil(ONE_MIN / 1000)),
})

export const aiChatLimiter = rateLimit({
  windowMs: ONE_MIN,
  max: parseInt(process.env.AI_CHAT_RATE_LIMIT_PER_MINUTE || '20'),
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => standardResponse(res, Math.ceil(ONE_MIN / 1000)),
})
