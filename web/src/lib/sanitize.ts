import DOMPurify from 'dompurify'

DOMPurify.setConfig({
  ALLOWED_TAGS: [
    'b', 'i', 'u', 's', 'em', 'strong', 'small', 'sub', 'sup',
    'p', 'br', 'hr', 'div', 'span', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
    'ul', 'ol', 'li', 'dl', 'dt', 'dd',
    'table', 'thead', 'tbody', 'tfoot', 'tr', 'th', 'td', 'caption', 'colgroup', 'col',
    'pre', 'code', 'blockquote', 'figure', 'figcaption',
    'a', 'img', 'video', 'audio', 'source',
    'iframe', 'embed', 'object', 'param',
  ],
  ALLOW_ATTR: [
    'href', 'target', 'rel', 'title', 'alt', 'src', 'width', 'height',
    'style', 'class', 'id', 'name', 'type', 'controls', 'autoplay', 'loop',
    'muted', 'poster', 'frameborder', 'allowfullscreen', 'loading', 'decoding',
    'colspan', 'rowspan', 'scope', 'headers', 'data-*',
  ],
  ADD_ATTR: ['target'],
  FORBID_TAGS: ['style', 'script', 'noscript', 'iframe', 'frame', 'embed', 'object', 'input', 'form', 'textarea', 'select', 'button'],
  ALLOW_DATA_ATTR: true,
})

const purify = (html: string): string => {
  if (!html || typeof html !== 'string') return ''
  return DOMPurify.sanitize(html)
}

export default purify
