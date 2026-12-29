const DEFAULT_MODEL = 'google/gemma-4-31b-it-20260402:free'
const DEFAULT_BASE_URL = 'https://openrouter.ai/api/v1'
const DEFAULT_TIMEOUT_MS = 30000

const getOpenAIConfig = () => ({
  apiKey: process.env.OPENAI_API_KEY,
  model: process.env.OPENAI_MODEL || DEFAULT_MODEL,
  baseUrl: (process.env.OPENAI_BASE_URL || DEFAULT_BASE_URL).replace(/\/+$/, ''),
  timeoutMs: Number(process.env.OPENAI_TIMEOUT_MS || DEFAULT_TIMEOUT_MS),
})

const formatContext = (context = {}) => JSON.stringify(context, null, 2)

const hasConfiguredApiKey = (apiKey) => {
  const value = String(apiKey || '').trim()
  return Boolean(value && !value.startsWith('your_'))
}

const getAssistantMessage = (data) => {
  const choiceDelta = data?.choices?.[0]?.delta
  if (typeof choiceDelta?.content === 'string' && choiceDelta.content.trim()) {
    return choiceDelta.content.trim()
  }

  const choiceMessage = data?.choices?.[0]?.message
  if (typeof choiceMessage?.content === 'string' && choiceMessage.content.trim()) {
    return choiceMessage.content.trim()
  }

  if (typeof data?.output_text === 'string' && data.output_text.trim()) {
    return data.output_text.trim()
  }

  const output = Array.isArray(data?.output) ? data.output : []
  for (const item of output) {
    const content = Array.isArray(item?.content) ? item.content : []
    for (const part of content) {
      const text = part?.text || part?.content?.[0]?.text
      if (typeof text === 'string' && text.trim()) return text.trim()
    }
  }

  return ''
}

const getAssistantStreamFragment = (data) => {
  const choiceDelta = data?.choices?.[0]?.delta
  if (typeof choiceDelta?.content === 'string' && choiceDelta.content) {
    return choiceDelta.content
  }

  const choiceMessage = data?.choices?.[0]?.message
  if (typeof choiceMessage?.content === 'string' && choiceMessage.content) {
    return choiceMessage.content
  }

  if (typeof data?.output_text === 'string' && data.output_text) {
    return data.output_text
  }

  const output = Array.isArray(data?.output) ? data.output : []
  for (const item of output) {
    const content = Array.isArray(item?.content) ? item.content : []
    for (const part of content) {
      const text = part?.text || part?.content?.[0]?.text
      if (typeof text === 'string' && text) return text
    }
  }

  return ''
}

const parseSsePayload = (responseText) => {
  const chunks = []
  let model = ''
  let usage = null
  let lastData = null

  for (const line of responseText.split(/\r?\n/)) {
    const trimmed = line.trim()
    if (!trimmed.startsWith('data:')) continue

    const payload = trimmed.slice(5).trim()
    if (!payload || payload === '[DONE]') continue

    const data = JSON.parse(payload)
    lastData = data
    if (data.model) model = data.model
    if (data.usage) usage = data.usage

    const content = getAssistantStreamFragment(data)
    if (content) chunks.push(content)
  }

  return {
    data: lastData || {},
    content: chunks.join('').trim(),
    model,
    usage,
  }
}

const parseAiResponse = (responseText) => {
  const text = String(responseText || '').trim()
  if (!text) return { data: {}, content: '', model: '', usage: null }

  if (text.split(/\r?\n/).some((line) => line.trim().startsWith('data:'))) {
    return parseSsePayload(text)
  }

  const data = JSON.parse(text)
  return {
    data,
    content: getAssistantMessage(data),
    model: data.model || '',
    usage: data.usage || null,
  }
}

const scrubInternalText = (content) => {
  return String(content || '')
    .split(/\r?\n/)
    .filter((line) => {
      const lower = line.toLowerCase()
      return ![
        'context',
        'user.latest_orders',
        'latest_orders',
        'owned_plants',
        'public_products',
        'product_catalog_summary',
        'api',
        'database',
        'db',
        'sql',
        'model',
        'codex',
        'openrouter',
        'openai',
      ].some((token) => lower.includes(token))
    })
    .join('\n')
}

const sanitizeAssistantContent = (content) => {
  return scrubInternalText(content)
    .replace(/\*\*/g, '')
    .replace(/[\p{Extended_Pictographic}\uFE0F]/gu, '')
    .replace(/-\s{2,}/g, '- ')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

const getCustomerFacingHistoryContent = (message) => {
  const content = String(message.content || '').slice(0, 4000)
  if (message.role !== 'assistant') return content
  return sanitizeAssistantContent(content)
}

export const OpenAIService = {
  async createChatCompletion({ messages = [], context = {}, user = null }) {
    const config = getOpenAIConfig()

    if (!hasConfiguredApiKey(config.apiKey)) {
      throw new Error('OPENAI_API_KEY is not configured')
    }

    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), config.timeoutMs)

    const systemPrompt = [
      'Bạn là trợ lý chăm sóc khách hàng của iWE FARM, trả lời thân thiện, ngắn gọn, rõ ràng bằng tiếng Việt.',
      'Chỉ dùng tiếng Việt. Không dùng tiếng Anh, tiếng Trung hoặc ngôn ngữ khác trong câu trả lời.',
      'Bạn chỉ được tư vấn/hỗ trợ dựa trên thông tin hệ thống iWE FARM cung cấp.',
      'Luôn trả lời theo góc nhìn khách hàng. Không nhắc hoặc hiển thị dữ liệu nội bộ, tên trường kỹ thuật, JSON, CONTEXT, DB, database, SQL, API, OpenAI, OpenRouter, model, Codex, token, log, server hoặc cấu hình.',
      'Nếu khách hỏi bạn kiểm tra dữ liệu từ đâu, chỉ nói: Em kiểm tra theo thông tin hiện có trên hệ thống iWE FARM. Không giải thích kỹ thuật.',
      'Nếu không tìm thấy đơn hàng/cây/thông tin của khách, nói tự nhiên: Em chưa thấy thông tin này trên tài khoản của anh/chị. Anh/chị vui lòng kiểm tra lại tài khoản hoặc liên hệ admin iWE FARM để được hỗ trợ. Không nói mảng trống, field trống, null hoặc tên biến.',
      'Trình bày để khách hàng dễ đọc: mỗi ý một dòng, ưu tiên danh sách gạch đầu dòng ngắn.',
      'Không dùng Markdown như **in đậm**, bảng markdown, emoji hoặc ký tự trang trí. Chỉ dùng văn bản thường.',
      'Khi liệt kê sản phẩm/cây/đơn hàng, chỉ hiển thị tối đa 5 mục phù hợp nhất. Nếu còn nhiều mục khác, thêm một dòng tóm tắt số lượng còn lại.',
      'Khi người dùng hỏi tổng số cây, loại cây hoặc năm 2024/2025/2026, dùng số lượng cây còn có sẵn theo từng loại/năm trong thông tin hệ thống.',
      'Mỗi mục sản phẩm nên theo mẫu: Tên - Giá - Còn - Vườn/luống/ô - Mã. Bỏ trường không có dữ liệu.',
      'Không tự bịa trạng thái đơn hàng, giá, QR, cây, vườn, luống, ô hoặc thông tin thanh toán.',
      'Cây mà khách đang sở hữu có trạng thái "Đang sở hữu" — KHÔNG được mô tả là "đã bán" hay "sold". "Đã bán"/"sold" trong hệ thống nghĩa là cây đã được bán CHO khách (tức khách đang sở hữu), không phải khách đã bán đi.',
      'Nếu thiếu dữ liệu hoặc không chắc, hãy nói không tìm thấy thông tin và đề nghị người dùng liên hệ admin.',
      'Không thực hiện hành động ghi dữ liệu. Bạn chỉ hỗ trợ đọc thông tin và hướng dẫn thao tác.',
      'Không đưa ra tư vấn pháp lý/tài chính/y tế. Với hợp đồng/điều khoản, chỉ tóm tắt theo nội dung hệ thống và khuyên người dùng đọc bản đầy đủ.',
      `Người dùng hiện tại: ${user ? `${user.full_name || user.email || user.phone || 'Người dùng'} (role: ${user.role || 'unknown'})` : 'khách chưa xác thực'}.`,
      `CONTEXT:\n${formatContext(context)}`,
    ].join('\n')

    try {
      const response = await fetch(`${config.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${config.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: config.model,
          messages: [
            { role: 'system', content: systemPrompt },
            ...messages.map((message) => ({
              role: message.role === 'assistant' ? 'assistant' : 'user',
              content: getCustomerFacingHistoryContent(message),
            })),
          ],
        }),
        signal: controller.signal,
      })

      if (!response.ok) {
        const errorText = await response.text()
        throw new Error(`AI API error ${response.status}: ${errorText}`)
      }

      const responseText = await response.text()
      const parsed = parseAiResponse(responseText)
      const content = sanitizeAssistantContent(parsed.content)

      if (!content) {
        throw new Error('AI API returned empty message')
      }

      return {
        content,
        model: parsed.model || parsed.data?.model || config.model,
        usage: parsed.usage || parsed.data?.usage || null,
      }
    } finally {
      clearTimeout(timeout)
    }
  },
}
