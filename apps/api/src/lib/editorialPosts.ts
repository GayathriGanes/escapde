import sanitizeHtml from 'sanitize-html'
import type { EditorialChannel, EditorialPost, Media, Prisma } from '@prisma/client'
import { prisma } from './prisma.js'

const ALLOWED_VIDEO_EMBED_HOSTS = new Set([
  'www.youtube.com',
  'youtube.com',
  'www.youtube-nocookie.com',
  'player.vimeo.com',
])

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

    // YouTube standard, shorts, share, and embed links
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

    // Vimeo standard and player embed links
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

const EDITORIAL_SANITIZE_OPTIONS: sanitizeHtml.IOptions = {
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
  },
  allowedSchemes: ['http', 'https', 'mailto', 'tel'],
  allowedSchemesByTag: {
    img: ['http', 'https'],
    video: ['http', 'https'],
    source: ['http', 'https'],
    iframe: ['https'],
  },
  allowProtocolRelative: false,
  allowedIframeHostnames: Array.from(ALLOWED_VIDEO_EMBED_HOSTS),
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
      if (widthMatch) {
        const clamped = Math.min(100, Math.max(25, Number(widthMatch[1])))
        nextAttribs['data-width'] = `${clamped}%`
      }
      return { tagName: 'figure', attribs: nextAttribs }
    },
    img: (_tagName, attribs): sanitizeHtml.Tag => {
      const src = attribs.src?.trim() || ''
      if (!isAllowedMediaSrc(src)) {
        return { tagName: 'span', attribs: {} }
      }
      return {
        tagName: 'img',
        attribs: {
          src,
          alt: (attribs.alt || '').slice(0, 300),
          ...(attribs.title ? { title: attribs.title.slice(0, 300) } : {}),
          loading: 'lazy',
        },
      }
    },
    video: (_tagName, attribs): sanitizeHtml.Tag => {
      const src = attribs.src?.trim() || ''
      if (src && !isAllowedMediaSrc(src)) {
        return { tagName: 'span', attribs: {} }
      }
      return {
        tagName: 'video',
        attribs: {
          ...(src ? { src } : {}),
          controls: 'controls',
          playsinline: 'playsinline',
          preload: 'metadata',
          ...(attribs.poster && isAllowedMediaSrc(attribs.poster)
            ? { poster: attribs.poster.trim() }
            : {}),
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

export function sanitizeEditorialHtml(raw: string | null | undefined): string {
  if (!raw) return ''
  const trimmed = raw.trim()
  if (!trimmed) return ''
  const cleaned = sanitizeHtml(trimmed, EDITORIAL_SANITIZE_OPTIONS).trim()
  const hasMedia = /<(?:img|video|iframe)\b/i.test(cleaned)
  const plainText = extractArticlePlainText(cleaned)
  if (!hasMedia && !plainText) return ''
  return cleaned
}

export function extractArticlePlainText(html: string | null | undefined): string {
  if (!html) return ''
  return html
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

export function deriveEditorialExcerpt(html: string | null | undefined, maxLen = 190): string {
  const plain = extractArticlePlainText(html)
  if (!plain) return ''
  if (plain.length <= maxLen) return plain
  return `${plain.slice(0, maxLen - 1).trimEnd()}…`
}

export function slugifyEditorialTitle(input: string): string {
  return (
    input
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 110) || 'story'
  )
}

export function isValidSlugFormat(slug: string): boolean {
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)
}

export function normalizeExternalUrl(raw?: string | null): { value: string | null; error?: string } {
  const trimmed = raw?.trim() || ''
  if (!trimmed) return { value: null }
  try {
    const parsed = new URL(trimmed)
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return { value: null, error: 'External link must start with http:// or https://.' }
    }
    return { value: parsed.toString() }
  } catch {
    return { value: null, error: 'Enter a valid external URL (for example, https://example.com).' }
  }
}

export async function resolveUniqueEditorialSlug(
  channel: EditorialChannel,
  baseSlug: string,
  excludeId?: string,
): Promise<string> {
  let candidate = slugifyEditorialTitle(baseSlug)
  let suffix = 2

  // Check collisions only within the same editorial channel
  while (true) {
    const existing = await prisma.editorialPost.findFirst({
      where: {
        channel,
        slug: candidate,
        ...(excludeId ? { id: { not: excludeId } } : {}),
      },
      select: { id: true },
    })
    if (!existing) return candidate
    candidate = `${slugifyEditorialTitle(baseSlug).slice(0, 100)}-${suffix}`
    suffix += 1
  }
}

export type EditorialPostWithRelations = Prisma.EditorialPostGetPayload<{
  include: {
    coverMedia: true
    createdBy: { select: { id: true; name: true; email: true } }
    updatedBy: { select: { id: true; name: true; email: true } }
  }
}>

export function serializeEditorialPost(post: EditorialPostWithRelations | (EditorialPost & { coverMedia?: Media | null })) {
  const preview = post.excerpt || deriveEditorialExcerpt(post.contentHtml)
  return {
    id: post.id,
    channel: post.channel === 'JOURNAL' ? 'journal' : 'travelogram',
    title: post.title,
    slug: post.slug,
    coverMediaId: post.coverMediaId,
    coverMedia: post.coverMedia
      ? {
          id: post.coverMedia.id,
          filename: post.coverMedia.filename,
          mimeType: post.coverMedia.mimeType,
          filesize: post.coverMedia.filesize,
          width: post.coverMedia.width,
          height: post.coverMedia.height,
          url: post.coverMedia.url,
          alt: post.coverMedia.alt,
        }
      : null,
    externalLink: post.externalLink,
    contentHtml: post.contentHtml,
    subtitle: post.excerpt ?? '',
    excerpt: preview,
    seoTitle: post.seoTitle,
    seoDescription: post.seoDescription,
    status: post.status,
    visible: post.visible,
    publishedAt: post.publishedAt ? post.publishedAt.toISOString() : null,
    createdAt: post.createdAt.toISOString(),
    updatedAt: post.updatedAt.toISOString(),
    ...('createdBy' in post && post.createdBy ? { createdBy: post.createdBy } : {}),
    ...('updatedBy' in post && post.updatedBy ? { updatedBy: post.updatedBy } : {}),
  }
}
