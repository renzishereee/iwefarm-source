export const validateMessage = (req, res, next) => {
  const { to_user_id, content, attachments } = req.body
  const errors = []

  if (!to_user_id) {
    errors.push('Recipient user ID is required')
  } else if (isNaN(parseInt(to_user_id))) {
    errors.push('Recipient user ID must be a valid number')
  }

  if (!content && !attachments) {
    errors.push('Message content or attachments are required')
  }

  if (content && typeof content === 'string' && content.length > 5000) {
    errors.push('Message content cannot exceed 5000 characters')
  }

  if (attachments) {
    if (!Array.isArray(attachments)) {
      errors.push('Attachments must be an array')
    } else {
      for (let i = 0; i < attachments.length; i++) {
        const attachment = attachments[i]
        if (!attachment.type || !attachment.url) {
          errors.push(`Attachment ${i + 1} must have type and url`)
        }
        if (attachment.type && !['image', 'video', 'audio', 'document', 'file'].includes(attachment.type)) {
          errors.push(`Attachment ${i + 1} type must be one of: image, video, audio, document, file`)
        }
        if (attachment.url && typeof attachment.url !== 'string') {
          errors.push(`Attachment ${i + 1} url must be a string`)
        }
      }
    }
  }

  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors
    })
  }

  next()
}

export const validateMessageUpdate = (req, res, next) => {
  const { content, attachments } = req.body
  const errors = []

  if (content === undefined && attachments === undefined) {
    errors.push('At least content or attachments must be provided for update')
  }

  if (content !== undefined) {
    if (content !== null && typeof content === 'string' && content.length > 5000) {
      errors.push('Message content cannot exceed 5000 characters')
    }
  }

  if (attachments !== undefined) {
    if (attachments !== null && !Array.isArray(attachments)) {
      errors.push('Attachments must be an array or null')
    } else if (Array.isArray(attachments)) {
      for (let i = 0; i < attachments.length; i++) {
        const attachment = attachments[i]
        if (!attachment.type || !attachment.url) {
          errors.push(`Attachment ${i + 1} must have type and url`)
        }
        if (attachment.type && !['image', 'video', 'audio', 'document', 'file'].includes(attachment.type)) {
          errors.push(`Attachment ${i + 1} type must be one of: image, video, audio, document, file`)
        }
        if (attachment.url && typeof attachment.url !== 'string') {
          errors.push(`Attachment ${i + 1} url must be a string`)
        }
      }
    }
  }

  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors
    })
  }

  next()
}

export const validateMessageId = (req, res, next) => {
  const { messageId } = req.params
  
  if (!messageId || isNaN(parseInt(messageId))) {
    return res.status(400).json({
      success: false,
      message: 'Valid message ID is required'
    })
  }

  next()
}

export const validateUserId = (req, res, next) => {
  const { otherUserId } = req.params
  
  if (!otherUserId || isNaN(parseInt(otherUserId))) {
    return res.status(400).json({
      success: false,
      message: 'Valid user ID is required'
    })
  }

  next()
}

export const validatePagination = (req, res, next) => {
  const { page, limit } = req.query
  
  if (page && (isNaN(parseInt(page)) || parseInt(page) < 1)) {
    return res.status(400).json({
      success: false,
      message: 'Page must be a positive integer'
    })
  }
  
  if (limit && (isNaN(parseInt(limit)) || parseInt(limit) < 1 || parseInt(limit) > 100)) {
    return res.status(400).json({
      success: false,
      message: 'Limit must be a positive integer between 1 and 100'
    })
  }

  next()
}