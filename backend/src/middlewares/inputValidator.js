const stripInjection = (value) => {
  if (typeof value !== 'string') return value
  return value.replace(/\$[\w]+/gi, '')
    .replace(/\b(DROP|DELETE|TRUNCATE|ALTER|EXEC|UNION|SELECT|INSERT|UPDATE|CREATE)\b\s*/gi, '')
}

const sanitizeValue = (value) => {
  if (typeof value === 'string') {
    value = value.trim()
    value = stripInjection(value)
    value = value.replace(/\0/g, '')
    return value
  }
  if (Array.isArray(value)) {
    return value.map(sanitizeValue)
  }
  if (value && typeof value === 'object') {
    return sanitizeObject(value)
  }
  return value
}

const sanitizeObject = (obj) => {
  if (!obj || typeof obj !== 'object') return obj
  const sanitized = {}
  for (const [key, value] of Object.entries(obj)) {
    if (key === '__proto__' || key === 'constructor' || key === 'prototype') continue
    sanitized[key] = sanitizeValue(value)
  }
  return sanitized
}

export const sanitizeInput = (req, res, next) => {
  try {
    if (req.body && typeof req.body === 'object') {
      req.body = sanitizeObject(req.body)
    }
    if (req.query && typeof req.query === 'object') {
      req.query = sanitizeObject(req.query)
    }
    if (req.params && typeof req.params === 'object') {
      req.params = sanitizeObject(req.params)
    }
    next()
  } catch (err) {
    next()
  }
}

export const rejectDuplicateParams = (req, res, next) => {
  const suspiciousKeys = Object.keys(req.query).filter(
    (key) => Array.isArray(req.query[key]) && req.query[key].length > 1
  )
  if (suspiciousKeys.length > 0) {
    return res.status(400).json({
      success: false,
      message: 'Tham số truy vấn không hợp lệ',
    })
  }
  next()
}

export const validateNumericId = (paramName = 'id') => {
  return (req, res, next) => {
    const id = req.params[paramName]
    if (id !== undefined) {
      const num = Number(id)
      if (!Number.isInteger(num) || num < 1) {
        return res.status(400).json({
          success: false,
          message: `ID không hợp lệ`,
        })
      }
    }
    next()
  }
}

export const validatePagination = (req, res, next) => {
  const { page, limit } = req.query

  if (page !== undefined) {
    const p = Number(page)
    if (!Number.isInteger(p) || p < 1) {
      return res.status(400).json({
        success: false,
        message: 'Page phải là số nguyên dương',
      })
    }
  }

  if (limit !== undefined) {
    const l = Number(limit)
    if (!Number.isInteger(l) || l < 1 || l > 100) {
      return res.status(400).json({
        success: false,
        message: 'Limit phải là số nguyên từ 1 đến 100',
      })
    }
  }

  next()
}
