function isLocalHostname(hostname: string): boolean {
  const lower = hostname.trim().toLowerCase()
  return (
    lower === 'localhost' ||
    lower === '127.0.0.1' ||
    lower === '0.0.0.0' ||
    lower === '[::1]' ||
    lower.endsWith('.local')
  )
}

function isRunningOnLocalBrowser(): boolean {
  if (typeof window === 'undefined') return false
  return isLocalHostname(window.location.hostname)
}

/**
 * Normalizes an HTTP(S) base URL by validating its scheme and stripping trailing slashes.
 */
export function normalizePublicWebsiteBaseUrl(raw?: string | null): string | null {
  const trimmed = raw?.trim()
  if (!trimmed) return null

  try {
    const parsed = new URL(trimmed)
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null
    }
    const cleanPath = parsed.pathname.replace(/\/+$/, '')
    return `${parsed.origin}${cleanPath}`
  } catch {
    return null
  }
}

export interface ResolvePublicWebsiteOptions {
  configuredUrl?: string | null
  isLocalBrowser?: boolean
}

function filterProductionPublicWebsiteBaseUrl(
  normalized: string | null,
  isLocalBrowser = isRunningOnLocalBrowser(),
): string | null {
  if (!normalized) {
    return null
  }

  try {
    const parsed = new URL(normalized)
    if (isLocalHostname(parsed.hostname) && !isLocalBrowser) {
      return null
    }
    return normalized
  } catch {
    return null
  }
}

/**
 * Resolves the canonical Escapde Travels public website base URL.
 * Local Vite development defaults to localhost:3000, while production builds
 * never silently fall back to localhost when VITE_PUBLIC_WEBSITE_URL is unset or local.
 */
export function resolvePublicWebsiteBaseUrl(
  options: ResolvePublicWebsiteOptions = {},
): string | null {
  const rawConfigured =
    options.configuredUrl !== undefined
      ? options.configuredUrl
      : (import.meta.env.VITE_PUBLIC_WEBSITE_URL as string | undefined)

  const normalized = normalizePublicWebsiteBaseUrl(rawConfigured)

  if (import.meta.env.DEV) {
    return normalized ?? 'http://localhost:3000'
  }

  return filterProductionPublicWebsiteBaseUrl(normalized, options.isLocalBrowser)
}

export function getPublicWebsiteBaseUrl(): string | null {
  return resolvePublicWebsiteBaseUrl()
}

export function buildPublicWebsiteUrl(
  path = '/',
  options?: ResolvePublicWebsiteOptions,
): string | null {
  const base = resolvePublicWebsiteBaseUrl(options)
  if (!base) return null

  const cleanPath = path.trim()
  if (!cleanPath || cleanPath === '/') {
    return base
  }
  return `${base}${cleanPath.startsWith('/') ? cleanPath : `/${cleanPath}`}`
}

function cleanSlugSegment(slug?: string | null): string {
  return (slug ?? '').trim().replace(/^\/+|\/+$/g, '')
}

export function getPublicDestinationUrl(
  slug?: string | null,
  options?: ResolvePublicWebsiteOptions,
): string | null {
  const clean = cleanSlugSegment(slug)
  if (!clean) return null
  return buildPublicWebsiteUrl(`/destinations/${encodeURIComponent(clean)}`, options)
}

export function getPublicPackageUrl(
  slug?: string | null,
  hash?: string,
  options?: ResolvePublicWebsiteOptions,
): string | null {
  const clean = cleanSlugSegment(slug)
  if (!clean) return null
  const cleanHash = hash?.trim().replace(/^#/, '')
  return buildPublicWebsiteUrl(
    `/packages/${encodeURIComponent(clean)}${cleanHash ? `#${cleanHash}` : ''}`,
    options,
  )
}

export function getPublicEditorialUrl(
  channel: 'journal' | 'travelogram',
  slug?: string | null,
  options?: ResolvePublicWebsiteOptions,
): string | null {
  const basePath = channel === 'journal' ? '/journals' : '/travelogram'
  const clean = cleanSlugSegment(slug)
  if (!clean) return buildPublicWebsiteUrl(basePath, options)
  return buildPublicWebsiteUrl(`${basePath}/${encodeURIComponent(clean)}`, options)
}
