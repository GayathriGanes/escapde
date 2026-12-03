import type { Destination, Media, Package, SiteSetting } from '@/payload-types'

const BACKEND_API_BASE = (process.env.API_BASE_URL || 'http://127.0.0.1:5000').replace(/\/$/, '')
const LIVE_API_BASE = 'https://fit-grace-95694995.figma.site'

export type PublicDestinationType = 'domestic' | 'international' | 'european'

export type PublicSectionType =
  | 'attractions'
  | 'accommodation'
  | 'festivals'
  | 'experiences'
  | 'cuisine'
  | 'travel_tips'
  | 'seasonal_guide'
  | 'custom'

export type PublicSectionLayout = 'grid' | 'cards' | 'list' | 'editorial' | 'timeline'

export interface PublicSectionCustomField {
  id: string
  label: string
  value: string
  visible: boolean
}

export interface PublicSectionItemFieldVisibility {
  location?: boolean
  websiteUrl?: boolean
  category?: boolean
  startDate?: boolean
  endDate?: boolean
  timing?: boolean
}

export interface PublicSectionItem {
  id: string
  title: string
  description?: string
  image?: Media | null
  location?: string
  websiteUrl?: string
  category?: string
  startDate?: string
  endDate?: string
  timing?: string
  visible?: boolean
  fieldVisibility?: PublicSectionItemFieldVisibility
  customFields?: PublicSectionCustomField[]
}

export interface PublicPageSection {
  id: string
  sectionType: PublicSectionType
  title: string
  subtitle?: string
  showSubtitle?: boolean
  description?: string
  image?: Media | null
  layout: PublicSectionLayout
  visible?: boolean
  order: number
  items: PublicSectionItem[]
}

export interface PublicPackage extends Omit<Package, 'startingPrice' | 'destination'> {
  destination?: Package['destination'] | null
  startingPrice: number | null
  showPrice?: boolean
}

export interface PublicDestination extends Omit<Destination, 'type' | 'heroImage' | 'shortDescription' | 'introduction'> {
  type: PublicDestinationType
  shortDescription?: string | null
  introduction?: string | null
  heroImage?: string | Media | null
  showBestTime?: boolean
  showRecommendedDuration?: boolean
  tags?: string[]
  showTags?: boolean
  addToHomePage?: boolean
  homePageVisible?: boolean
  homePageOrder?: number
  pageSections?: PublicPageSection[]
}

async function fetchBackendJson<T>(path: string): Promise<T> {
  const res = await fetch(`${BACKEND_API_BASE}${path}`, {
    headers: { Accept: 'application/json' },
    cache: 'no-store',
  })
  if (!res.ok) {
    const err = new Error(`Backend request failed (${res.status}) for ${path}`) as Error & {
      status?: number
    }
    err.status = res.status
    throw err
  }
  return (await res.json()) as T
}

async function fetchFallbackCollection<T>(collection: string, sortParam?: string): Promise<T[]> {
  const items: T[] = []
  let page = 1
  let hasNextPage = true

  while (hasNextPage) {
    const url = new URL(`/api/${collection}`, LIVE_API_BASE)
    url.searchParams.set('limit', '100')
    url.searchParams.set('page', String(page))
    url.searchParams.set('depth', '2')
    if (sortParam) url.searchParams.set('sort', sortParam)

    const res = await fetch(url.toString(), {
      headers: { Accept: 'application/json' },
      cache: 'no-store',
    })
    if (!res.ok) {
      throw new Error(`Fallback fetch failed for "${collection}": ${res.status}`)
    }
    const data = await res.json()
    if (Array.isArray(data.docs)) {
      items.push(...(data.docs as T[]))
    }
    hasNextPage = Boolean(data.hasNextPage)
    page += 1
  }

  return items
}

function isNextDynamicUsageError(err: unknown): boolean {
  return Boolean(
    err &&
      typeof err === 'object' &&
      'digest' in err &&
      (err as { digest?: string }).digest === 'DYNAMIC_SERVER_USAGE',
  )
}

export async function getHomepageDestinations(): Promise<{
  limit: number
  destinations: PublicDestination[]
}> {
  try {
    return await fetchBackendJson<{ limit: number; destinations: PublicDestination[] }>(
      '/api/public/homepage-destinations',
    )
  } catch (err) {
    if (isNextDynamicUsageError(err)) throw err
    console.warn('[travel-data] Falling back to featured destinations:', (err as Error).message)
    const all = await getDestinations()
    return {
      limit: 6,
      destinations: all.filter((d) => d.featured).slice(0, 6),
    }
  }
}

export async function getDestinations(): Promise<PublicDestination[]> {
  try {
    const data = await fetchBackendJson<{ destinations: PublicDestination[] }>(
      '/api/public/destinations',
    )
    return data.destinations
  } catch (err) {
    if (isNextDynamicUsageError(err)) throw err
    console.warn('[travel-data] Falling back to external destinations API:', (err as Error).message)
    const docs = await fetchFallbackCollection<PublicDestination>('destinations', 'name')
    return docs.sort((a, b) => a.name.localeCompare(b.name))
  }
}

export async function getDestination(slug: string): Promise<PublicDestination | null> {
  try {
    const data = await fetchBackendJson<{ destination: PublicDestination }>(
      `/api/public/destinations/${encodeURIComponent(slug)}`,
    )
    return data.destination
  } catch (err) {
    if (isNextDynamicUsageError(err)) throw err
    const status = (err as { status?: number }).status
    if (status === 404) {
      return null
    }
    console.warn(`[travel-data] Fallback lookup for destination "${slug}":`, (err as Error).message)
    const url = new URL('/api/destinations', LIVE_API_BASE)
    url.searchParams.set('where[slug][equals]', slug)
    url.searchParams.set('depth', '2')
    url.searchParams.set('limit', '1')
    const res = await fetch(url.toString(), { headers: { Accept: 'application/json' }, cache: 'no-store' })
    if (!res.ok) return null
    const json = await res.json()
    return (json.docs?.[0] as PublicDestination) ?? null
  }
}

export async function getPackages(): Promise<PublicPackage[]> {
  try {
    const data = await fetchBackendJson<{ packages: PublicPackage[] }>('/api/public/packages')
    return data.packages
  } catch (err) {
    if (isNextDynamicUsageError(err)) throw err
    console.warn('[travel-data] Falling back to external packages API:', (err as Error).message)
    const docs = await fetchFallbackCollection<PublicPackage>('packages', 'title')
    return docs.sort((a, b) => a.title.localeCompare(b.title))
  }
}

export async function getPackage(slug: string): Promise<PublicPackage | null> {
  try {
    const data = await fetchBackendJson<{ package: PublicPackage }>(
      `/api/public/packages/${encodeURIComponent(slug)}`,
    )
    return data.package
  } catch (err) {
    if (isNextDynamicUsageError(err)) throw err
    const status = (err as { status?: number }).status
    if (status === 404) return null
    const url = new URL('/api/packages', LIVE_API_BASE)
    url.searchParams.set('where[slug][equals]', slug)
    url.searchParams.set('depth', '2')
    url.searchParams.set('limit', '1')
    const res = await fetch(url.toString(), { headers: { Accept: 'application/json' }, cache: 'no-store' })
    if (!res.ok) return null
    const json = await res.json()
    return (json.docs?.[0] as PublicPackage) ?? null
  }
}

export async function getSiteSettings(): Promise<SiteSetting> {
  try {
    const data = await fetchBackendJson<{ settings: SiteSetting | null }>('/api/public/site-settings')
    if (data.settings) return data.settings
  } catch (err) {
    if (isNextDynamicUsageError(err)) throw err
    // Fall back below
  }
  const url = new URL('/api/globals/site-settings', LIVE_API_BASE)
  const res = await fetch(url.toString(), { headers: { Accept: 'application/json' }, cache: 'no-store' })
  if (!res.ok) {
    throw new Error(`Failed to fetch global "site-settings": ${res.status}`)
  }
  return (await res.json()) as SiteSetting
}
