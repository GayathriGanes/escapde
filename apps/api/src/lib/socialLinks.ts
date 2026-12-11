import crypto from 'crypto'

export interface SocialLinkItem {
  id: string
  platform: string
  name: string
  url: string
  icon: string
  enabled: boolean
  order: number
  isCustom: boolean
}

export interface PublicSocialLink {
  id: string
  platform: string
  name: string
  url: string
  icon: string
  order: number
}

export interface PredefinedSocialPlatform {
  platform: string
  name: string
  icon: string
  placeholder: string
}

export const PREDEFINED_SOCIAL_PLATFORMS: PredefinedSocialPlatform[] = [
  {
    platform: 'instagram',
    name: 'Instagram',
    icon: 'instagram',
    placeholder: 'https://www.instagram.com/yourhandle',
  },
  {
    platform: 'facebook',
    name: 'Facebook',
    icon: 'facebook',
    placeholder: 'https://www.facebook.com/yourpage',
  },
  {
    platform: 'youtube',
    name: 'YouTube',
    icon: 'youtube',
    placeholder: 'https://www.youtube.com/@yourchannel',
  },
  {
    platform: 'linkedin',
    name: 'LinkedIn',
    icon: 'linkedin',
    placeholder: 'https://www.linkedin.com/company/yourcompany',
  },
  {
    platform: 'pinterest',
    name: 'Pinterest',
    icon: 'pinterest',
    placeholder: 'https://www.pinterest.com/yourprofile',
  },
  {
    platform: 'x',
    name: 'X (Twitter)',
    icon: 'x',
    placeholder: 'https://x.com/yourhandle',
  },
  {
    platform: 'whatsapp',
    name: 'WhatsApp',
    icon: 'whatsapp',
    placeholder: 'https://wa.me/919342731932',
  },
  {
    platform: 'telegram',
    name: 'Telegram',
    icon: 'telegram',
    placeholder: 'https://t.me/yourchannel',
  },
  {
    platform: 'tiktok',
    name: 'TikTok',
    icon: 'tiktok',
    placeholder: 'https://www.tiktok.com/@yourhandle',
  },
  {
    platform: 'threads',
    name: 'Threads',
    icon: 'threads',
    placeholder: 'https://www.threads.net/@yourhandle',
  },
]

const PREDEFINED_PLATFORM_MAP = new Map(
  PREDEFINED_SOCIAL_PLATFORMS.map((p) => [p.platform, p]),
)

const ALLOWED_CUSTOM_ICONS = new Set([
  'globe',
  'share',
  'message',
  'camera',
  'video',
  'compass',
  'map-pin',
  'mail',
  'link',
])

const PREDEFINED_ALIASES: Record<string, string> = {
  twitter: 'x',
  'x-twitter': 'x',
  xtwitter: 'x',
  'x (twitter)': 'x',
  yt: 'youtube',
  ig: 'instagram',
  fb: 'facebook',
  wa: 'whatsapp',
}

export function normalizePlatformSlug(raw: string): string {
  const lower = raw.trim().toLowerCase()
  if (PREDEFINED_ALIASES[lower]) {
    return PREDEFINED_ALIASES[lower]
  }
  const slug = lower
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
  return PREDEFINED_ALIASES[slug] || slug
}

export function isValidSocialProfileUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim()
  if (!trimmed || trimmed.length > 1000) return false
  if (/[\s\u0000-\u001F\u007F]/.test(trimmed)) return false

  try {
    const parsed = new URL(trimmed)
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return false
    }
    if (!parsed.hostname || !parsed.hostname.includes('.')) {
      return false
    }
    return true
  } catch {
    return false
  }
}

function sanitizeLabel(value: unknown, maxLen = 80): string {
  if (typeof value !== 'string') return ''
  return value
    .replace(/<[^>]*>/g, '')
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLen)
}

export function normalizeAndValidateSocialLinks(raw: unknown): {
  links: SocialLinkItem[]
  error?: string
} {
  if (!Array.isArray(raw)) {
    return { links: [], error: 'Social links must be a list of social link items.' }
  }

  if (raw.length > 50) {
    return { links: [], error: 'A maximum of 50 social links is supported.' }
  }

  const seenPlatforms = new Set<string>()
  const normalized: SocialLinkItem[] = []

  for (let i = 0; i < raw.length; i++) {
    const item = raw[i]
    if (!item || typeof item !== 'object') {
      return { links: [], error: `Invalid social link entry at position ${i + 1}.` }
    }

    const rec = item as Record<string, unknown>
    const rawName = sanitizeLabel(rec.name, 80)
    const rawPlatform = sanitizeLabel(rec.platform, 80)
    const platform = normalizePlatformSlug(rawPlatform || rawName)

    if (!platform) {
      return { links: [], error: `Platform name is required for social link #${i + 1}.` }
    }

    const predefined = PREDEFINED_PLATFORM_MAP.get(platform)
    const isCustom = predefined ? false : rec.isCustom !== false
    const name = predefined ? predefined.name : rawName || platform

    if (!name) {
      return { links: [], error: `Platform name is required for social link #${i + 1}.` }
    }

    if (seenPlatforms.has(platform)) {
      return {
        links: [],
        error: `Duplicate entry for "${name}". Please edit the existing link instead.`,
      }
    }
    seenPlatforms.add(platform)

    const url = typeof rec.url === 'string' ? rec.url.trim() : ''
    const enabled = rec.enabled === true

    if (enabled && !url) {
      return {
        links: [],
        error: `Please enter a profile URL for "${name}" before enabling it.`,
      }
    }

    if (url && !isValidSocialProfileUrl(url)) {
      return {
        links: [],
        error: `Invalid URL for "${name}". Only valid http:// or https:// profile URLs are allowed.`,
      }
    }

    const requestedIcon = sanitizeLabel(rec.icon, 40).toLowerCase()
    const icon = predefined
      ? predefined.icon
      : ALLOWED_CUSTOM_ICONS.has(requestedIcon)
        ? requestedIcon
        : 'globe'

    const orderNum = Number(rec.order)
    const id =
      sanitizeLabel(rec.id, 120) ||
      (predefined ? predefined.platform : `custom-${platform}-${crypto.randomUUID().slice(0, 8)}`)

    normalized.push({
      id,
      platform,
      name,
      url,
      icon,
      enabled,
      order: Number.isFinite(orderNum) && orderNum > 0 ? Math.trunc(orderNum) : i + 1,
      isCustom,
    })
  }

  const ordered = normalized
    .sort((a, b) => a.order - b.order)
    .map((item, idx) => ({ ...item, order: idx + 1 }))

  return { links: ordered }
}

export function serializePublicSocialLinks(raw: unknown): PublicSocialLink[] {
  if (!Array.isArray(raw)) return []

  const results: PublicSocialLink[] = []
  for (let i = 0; i < raw.length; i++) {
    const item = raw[i]
    if (!item || typeof item !== 'object') continue
    const rec = item as Record<string, unknown>

    if (rec.enabled !== true) continue
    const url = typeof rec.url === 'string' ? rec.url.trim() : ''
    if (!isValidSocialProfileUrl(url)) continue

    const platform = normalizePlatformSlug(
      typeof rec.platform === 'string' && rec.platform.trim()
        ? rec.platform
        : typeof rec.name === 'string'
          ? rec.name
          : '',
    )
    if (!platform) continue

    const predefined = PREDEFINED_PLATFORM_MAP.get(platform)
    const name = predefined ? predefined.name : sanitizeLabel(rec.name, 80) || platform
    const requestedIcon = sanitizeLabel(rec.icon, 40).toLowerCase()
    const icon = predefined
      ? predefined.icon
      : ALLOWED_CUSTOM_ICONS.has(requestedIcon)
        ? requestedIcon
        : 'globe'
    const orderNum = Number(rec.order)

    results.push({
      id: sanitizeLabel(rec.id, 120) || platform,
      platform,
      name,
      url,
      icon,
      order: Number.isFinite(orderNum) && orderNum > 0 ? Math.trunc(orderNum) : i + 1,
    })
  }

  return results.sort((a, b) => a.order - b.order)
}
