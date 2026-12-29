import jwt from 'jsonwebtoken'
import dotenv from 'dotenv'
import { User } from '../models/index.js'
import { hasPermission, PERMISSION_KEYS } from '../config/permissions.js'

dotenv.config()

const normalizePermissions = (permissions) => {
  if (!permissions) return null
  if (typeof permissions === 'object') return permissions

  if (typeof permissions === 'string') {
    try {
      return JSON.parse(permissions)
    } catch (error) {
      console.warn('Could not parse user permissions JSON:', error.message)
    }
  }

  return null
}

const normalizeRequiredRoles = (requiredRoles) => {
  if (!requiredRoles) return []
  return Array.isArray(requiredRoles) ? requiredRoles : [requiredRoles]
}

const routePermissionModules = [
  { patterns: ['/processed-ginseng-products'], module: 'ginseng_products' },
  { patterns: ['/product-fees'], module: 'product_fees' },
  { patterns: ['/product-services'], module: 'product_services' },
  { patterns: ['/shipping-fees'], module: 'shipping_fees' },
  { patterns: ['/payment-methods'], module: 'payment_methods' },
  { patterns: ['/master-wallet'], module: 'master_wallet' },
  { patterns: ['/commission-levels', '/commissions'], module: 'commissions' },
  { patterns: ['/rank-tree', '/rank-conditions', '/ranks'], module: 'ranks' },
  { patterns: ['/branch-products', '/branch-product-logs', '/branches'], module: 'branches' },
  { patterns: ['/users', '/user'], module: 'users' },
  { patterns: ['/products'], module: 'products' },
  { patterns: ['/gardens'], module: 'gardens' },
  { patterns: ['/beds'], module: 'beds' },
  { patterns: ['/orders'], module: 'orders' },
  { patterns: ['/wallets'], module: 'wallets' },
  { patterns: ['/transactions'], module: 'transactions' },
  { patterns: ['/articles'], module: 'articles' },
  { patterns: ['/categories'], module: 'categories' },
  { patterns: ['/trading'], module: 'trading' },
  { patterns: ['/banners'], module: 'banners' },
  { patterns: ['/complaints'], module: 'complaints' },
  { patterns: ['/settings'], module: 'settings' },
  { patterns: ['/notifications'], module: 'notifications' },
]

const getRouteText = (req) =>
  `${req.baseUrl || ''} ${req.path || ''} ${req.originalUrl || ''}`.toLowerCase()

const getRoutePermissionModule = (req) => {
  const routeText = getRouteText(req)
  return routePermissionModules.find(({ patterns }) =>
    patterns.some((pattern) => routeText.includes(pattern))
  )?.module || null
}

const getActionCandidates = (method = 'GET') => {
  switch (method.toUpperCase()) {
    case 'GET':
      return ['view', 'manage']
    case 'POST':
      return ['create', 'manage']
    case 'PUT':
    case 'PATCH':
      return ['edit', 'manage']
    case 'DELETE':
      return ['delete', 'manage']
    default:
      return ['manage']
  }
}

const getPermissionCandidates = (req) => {
  const module = getRoutePermissionModule(req)
  if (!module) return []

  return getActionCandidates(req.method)
    .map((action) => `${module}.${action}`)
    .filter((permissionKey) => PERMISSION_KEYS.includes(permissionKey))
}

const SENSITIVE_FALLBACK_MODULES = new Set([
  'users', 'master_wallet', 'wallets', 'transactions', 'commissions',
  'settings', 'payment_methods', 'ranks',
])

const hasAnyRoutePermission = (user, req) => {
  const module = getRoutePermissionModule(req)
  if (module && SENSITIVE_FALLBACK_MODULES.has(module)) return false
  const candidates = getPermissionCandidates(req)
  return candidates.some((permissionKey) => hasPermission(user, permissionKey))
}

const extractToken = (ctx) => {
  if (ctx && typeof ctx.handshake !== 'undefined') {
    const token = ctx.handshake.auth?.token || ctx.handshake.headers?.authorization || ctx.handshake.headers?.Authorization
    if (!token) return null
    return token.startsWith('Bearer ') ? token.replace('Bearer ', '') : token
  }

  if (ctx && typeof ctx.header === 'function') {
    const authHeader = ctx.header('Authorization')
    if (!authHeader) return null
    return authHeader.startsWith('Bearer ') ? authHeader.replace('Bearer ', '') : authHeader
  }

  return null
}

export const authenticateToken = async (a, b, c) => {
  const isSocket = typeof a?.handshake !== 'undefined' && typeof b === 'function'
  const ctx = isSocket ? a : a
  const next = isSocket ? b : c

  try {
    const token = extractToken(ctx)
    if (!token) {
      const err = new Error('No token provided')
      if (isSocket) return next(err)
      return b.status(401).json({ success: false, message: 'Truy cập bị từ chối, không có token' })
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET)

    if (decoded.id) {
      try {
        const user = await User.findOne({
          where: { id: decoded.id },
          attributes: ['id', 'is_active', 'role', 'permissions'],
          raw: true
        })

        if (!user || !user.is_active) {
          const err = new Error('User account is deactivated or deleted')
          if (isSocket) return next(err)
          return b.status(401).json({ 
            success: false, 
            message: 'Tài khoản của bạn đã bị vô hiệu hóa. Vui lòng liên hệ admin.' 
          })
        }

        decoded.role = user.role
        decoded.permissions = normalizePermissions(user.permissions)
      } catch (dbError) {
        console.error('Database error checking user status:', dbError)
        const err = new Error('Could not verify user status')
        if (isSocket) return next(err)
        return b.status(503).json({
          success: false,
          message: 'Tạm thời không xác thực được tài khoản, vui lòng thử lại.'
        })
      }
    }

    if (isSocket) {
      a.data = a.data || {}
      a.data.user = decoded
      try {
        a.user = decoded
      } catch (e) {
      }
      return next()
    }

    a.user = decoded
    return next()
  } catch (error) {
    console.error('JWT error:', error.message)
    if (isSocket) return b(new Error('Authentication error: Invalid token'))
    return b.status(401).json({ success: false, message: 'Token không hợp lệ hoặc đã hết hạn' })
  }
}

export const optionalAuthenticateToken = async (req, res, next) => {
  const token = extractToken(req)
  if (!token) return next()

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET)
    if (decoded.id) {
      const user = await User.findOne({
        where: { id: decoded.id },
        attributes: ['id', 'is_active', 'role', 'permissions'],
        raw: true
      })

      if (!user || !user.is_active) return next()
      decoded.role = user.role
      decoded.permissions = normalizePermissions(user.permissions)
    }

    req.user = decoded
  } catch (error) {
    console.warn('Optional JWT ignored:', error.message)
  }

  return next()
}

export const authorize = (requiredRoles = []) => {
  const normalizedRequiredRoles = normalizeRequiredRoles(requiredRoles)

  return (a, b, c) => {
    const isSocket = typeof a?.handshake !== 'undefined' && typeof b === 'function'
    const req = isSocket ? a.request || {} : a
    const next = isSocket ? b : c
    const res = isSocket ? null : b
    const user = isSocket ? a.data?.user || a.user || req.user : req.user

    try {
      if (normalizedRequiredRoles.length) {
        const role = user?.role
        if (!normalizedRequiredRoles.includes(role)) {
          if (!isSocket && hasAnyRoutePermission(user, req)) {
            return next()
          }

          if (isSocket) return next(new Error('Unauthorized'))
          return res.status(403).json({ success: false, message: 'Truy cập bị từ chối, quyền hạn không đủ' })
        }
      }
      return next()
    } catch (error) {
      console.error('Authorization error:', error.message)
      if (isSocket) return next(new Error('Authorization error'))
      return res.status(403).json({ success: false, message: 'Lỗi phân quyền' })
    }
  }
}

export const requireAuth = (requiredRoles = []) => {
  return [authenticateToken, authorize(requiredRoles)]
}
