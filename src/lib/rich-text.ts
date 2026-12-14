import sanitizeHtml from 'sanitize-html'

const ALLOWED_VIDEO_EMBED_HOSTS = [
  'www.youtube.com',
  'youtube.com',
  'www.youtube-nocookie.com',
  'player.vimeo.com',
]

function getPublicApiOrigin(): string {
  return (process.env.NEXT_PUBLIC_API_URL || '').replace(/\/$/, '')
}

function resolveInlineMediaSrc(rawSrc: string): string {
  const trimmed = rawSrc.trim()
  if (!trimmed) return ''
  const apiOrigin = getPublicApiOrigin()
  if (
    apiOrigin &&
    (trimmed.startsWith('/uploads/') || trimmed.startsWith('/api/media/file/'))
  ) {
    return `${apiOrigin}${trimmed}`
  }
  return trimmed
}

function isAllowedMediaSrc(rawSrc: string): boolean {
  const trimmed = rawSrc.trim()
  if (!trimmed) return false
  if (trimmed.startsWith('/uploads/') || trimmed.startsWith('/api/media/file/')) {
    return true
  }
  try {
    const parsed = new URL(trimmed)
    return parsed.protocol === 'https:' || parsed.protocol === 'http:'
  } catch {
    return false
  }
}

export function normalizeVideoEmbedUrl(rawUrl: string): string | null {
  const trimmed = rawUrl.trim()
  if (!trimmed) return null
  try {
    const parsed = new URL(trimmed)
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null
    const host = parsed.hostname.toLowerCase()

    if (host === 'youtu.be') {
      const videoId = parsed.pathname.replace(/^\/+/, '').split('/')[0]
      if (/^[a-zA-Z0-9_-]{6,20}$/.test(videoId)) {
        return `https://www.youtube-nocookie.com/embed/${videoId}`
      }
      return null
    }

    if (
      host === 'youtube.com' ||
      host === 'www.youtube.com' ||
      host === 'm.youtube.com' ||
      host === 'www.youtube-nocookie.com'
    ) {
      let videoId = ''
      if (parsed.pathname.startsWith('/embed/')) {
        videoId = parsed.pathname.slice('/embed/'.length).split('/')[0]
      } else if (parsed.pathname.startsWith('/shorts/')) {
        videoId = parsed.pathname.slice('/shorts/'.length).split('/')[0]
      } else if (parsed.pathname === '/watch') {
        videoId = parsed.searchParams.get('v') || ''
      }
      if (/^[a-zA-Z0-9_-]{6,20}$/.test(videoId)) {
        return `https://www.youtube-nocookie.com/embed/${videoId}`
      }
      return null
    }

    if (host === 'vimeo.com' || host === 'www.vimeo.com' || host === 'player.vimeo.com') {
      const match = parsed.pathname.match(/\/(?:video\/)?(\d{5,15})/)
      if (match?.[1]) {
        return `https://player.vimeo.com/video/${match[1]}`
      }
      return null
    }

    return null
  } catch {
    return null
  }
}

const RICH_TEXT_SANITIZE_OPTIONS: sanitizeHtml.IOptions = {
  allowedTags: [
    'p',
    'br',
    'strong',
    'b',
    'em',
    'i',
    'u',
    's',
    'strike',
    'del',
    'h1',
    'h2',
    'h3',
    'h4',
    'ul',
    'ol',
    'li',
    'a',
    'blockquote',
    'figure',
    'figcaption',
    'img',
    'video',
    'source',
    'iframe',
  ],
  allowedAttributes: {
    a: ['href', 'target', 'rel'],
    p: ['style'],
    h1: ['style'],
    h2: ['style'],
    h3: ['style'],
    h4: ['style'],
    ul: ['style'],
    ol: ['style'],
    li: ['style'],
    blockquote: ['style'],
    figure: ['style', 'data-media-type', 'data-align', 'data-width'],
    figcaption: ['style'],
    img: ['src', 'alt', 'title', 'loading'],
    video: ['src', 'controls', 'playsinline', 'preload', 'poster'],
    source: ['src', 'type'],
    iframe: ['src', 'title', 'allow', 'allowfullscreen', 'loading', 'referrerpolicy'],
  },
  allowedStyles: {
    '*': {
      'text-align': [/^(left|center|right|justify)$/],
    },
    figure: {
      'max-width': [/^\d{2,3}%$/],
    },
  },
  allowedSchemes: ['http', 'https', 'mailto', 'tel'],
  allowedSchemesByTag: {
    img: ['http', 'https'],
    video: ['http', 'https'],
    source: ['http', 'https'],
    iframe: ['https'],
  },
  allowProtocolRelative: false,
  allowedIframeHostnames: ALLOWED_VIDEO_EMBED_HOSTS,
  transformTags: {
    a: (_tagName, attribs): sanitizeHtml.Tag => {
      const href = attribs.href?.trim() || ''
      const isExternal = /^https?:\/\//i.test(href)
      return {
        tagName: 'a',
        attribs: {
          href,
          ...(isExternal ? { target: '_blank', rel: 'noopener noreferrer' } : {}),
        },
      }
    },
    figure: (_tagName, attribs): sanitizeHtml.Tag => {
      const nextAttribs: Record<string, string> = {}
      const mediaType = attribs['data-media-type']
      if (mediaType === 'image' || mediaType === 'video' || mediaType === 'embed') {
        nextAttribs['data-media-type'] = mediaType
      }
      const align = attribs['data-align']
      if (align === 'left' || align === 'center' || align === 'right' || align === 'full') {
        nextAttribs['data-align'] = align
      }
      const rawWidth = attribs['data-width']?.trim() || ''
      const widthMatch = rawWidth.match(/^(\d{2,3})%$/)
      if (widthMatch && align !== 'full') {
        const clamped = Math.min(100, Math.max(25, Number(widthMatch[1])))
        nextAttribs['data-width'] = `${clamped}%`
        nextAttribs.style = `max-width: ${clamped}%`
      }
      return { tagName: 'figure', attribs: nextAttribs }
    },
    img: (_tagName, attribs): sanitizeHtml.Tag => {
      const rawSrc = attribs.src?.trim() || ''
      if (!isAllowedMediaSrc(rawSrc)) {
        return { tagName: 'span', attribs: {} }
      }
      return {
        tagName: 'img',
        attribs: {
          src: resolveInlineMediaSrc(rawSrc),
          alt: (attribs.alt || '').slice(0, 300),
          ...(attribs.title ? { title: attribs.title.slice(0, 300) } : {}),
          loading: 'lazy',
        },
      }
    },
    video: (_tagName, attribs): sanitizeHtml.Tag => {
      const rawSrc = attribs.src?.trim() || ''
      if (rawSrc && !isAllowedMediaSrc(rawSrc)) {
        return { tagName: 'span', attribs: {} }
      }
      return {
        tagName: 'video',
        attribs: {
          ...(rawSrc ? { src: resolveInlineMediaSrc(rawSrc) } : {}),
          controls: 'controls',
          playsinline: 'playsinline',
          preload: 'metadata',
          ...(attribs.poster && isAllowedMediaSrc(attribs.poster)
            ? { poster: resolveInlineMediaSrc(attribs.poster) }
            : {}),
        },
      }
    },
    source: (_tagName, attribs): sanitizeHtml.Tag => {
      const rawSrc = attribs.src?.trim() || ''
      if (!isAllowedMediaSrc(rawSrc)) {
        return { tagName: 'span', attribs: {} }
      }
      return {
        tagName: 'source',
        attribs: {
          src: resolveInlineMediaSrc(rawSrc),
          ...(attribs.type ? { type: attribs.type } : {}),
        },
      }
    },
    iframe: (_tagName, attribs): sanitizeHtml.Tag => {
      const normalized = normalizeVideoEmbedUrl(attribs.src || '')
      if (!normalized) {
        return { tagName: 'span', attribs: {} }
      }
      return {
        tagName: 'iframe',
        attribs: {
          src: normalized,
          title: (attribs.title || 'Embedded video').slice(0, 160),
          allow: 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture',
          allowfullscreen: 'allowfullscreen',
          loading: 'lazy',
          referrerpolicy: 'strict-origin-when-cross-origin',
        },
      }
    },
  },
}

const HTML_TAG_REGEX = /<\/?[a-z][\s\S]*>/i

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

export function stripHtmlToPlainText(value: string | null | undefined): string {
  if (!value) return ''
  return value
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim()
}

export function isRichTextEmpty(value: string | null | undefined): boolean {
  if (!value) return true
  if (/<(?:img|video|iframe)\b/i.test(value)) return false
  return stripHtmlToPlainText(value).length === 0
}

export function sanitizeRichText(value: string | null | undefined): string {
  if (!value) return ''
  const trimmed = value.trim()
  if (!trimmed) return ''

  const cleaned = sanitizeHtml(trimmed, RICH_TEXT_SANITIZE_OPTIONS).trim()
  if (!cleaned || isRichTextEmpty(cleaned)) return ''
  return cleaned
}

/**
 * Formats either HTML rich text or legacy plain-text content (paragraphs & line breaks)
 * into sanitized markup ready for SSR/client rendering.
 */
export function formatRichTextHtml(value: string | null | undefined): string {
  if (!value) return ''
  const trimmed = value.trim()
  if (!trimmed) return ''

  if (HTML_TAG_REGEX.test(trimmed)) {
    return sanitizeRichText(trimmed)
  }

  return trimmed
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean)
    .map((block) => `<p>${escapeHtml(block).replace(/\n/g, '<br />')}</p>`)
    .join('')
}
