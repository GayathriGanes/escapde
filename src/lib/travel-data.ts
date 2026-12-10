import type { Destination, Media, Package, SiteSetting } from '@/payload-types'

const BACKEND_API_BASE = (
  process.env.API_BASE_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  'http://127.0.0.1:5000'
).replace(/\/$/, '')

const DEFAULT_SITE_SETTINGS = {
  id: 'site-settings',
  brandName: 'Escapde Travels',
  tagline: 'Where Every Journeys Perfectly Mapped',
  phone: '+91 93427 31932',
  email: 'bookingbyescapde@gmail.com',
  instagram: '@escapde.planners',
  address: '1836, Thadagam Road, Kovilmedu, Coimbatore, India.',
  whatsapp: '+91 93427 31932',
  businessHours: 'Mon - Sat, 10:00 AM - 7:00 PM IST',
} as unknown as SiteSetting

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

function isNextDynamicUsageError(err: unknown): boolean {
  return Boolean(
    err &&
      typeof err === 'object' &&
      'digest' in err &&
      (err as { digest?: string }).digest === 'DYNAMIC_SERVER_USAGE',
  )
}

async function fetchBackendJson<T>(path: string): Promise<T> {
  const url = `${BACKEND_API_BASE}${path}`
  let res: Response
  try {
    res = await fetch(url, {
      headers: { Accept: 'application/json' },
      cache: 'no-store',
    })
  } catch (err) {
    if (isNextDynamicUsageError(err)) throw err
    console.error(`[travel-data] Express API unreachable (${url}):`, (err as Error).message)
    throw new Error(`Express API unreachable for ${path}: ${(err as Error).message}`)
  }

  if (!res.ok) {
    const err = new Error(`Express API request failed (${res.status}) for ${path}`) as Error & {
      status?: number
    }
    err.status = res.status
    if (res.status !== 404) {
      console.error(`[travel-data] Express API error ${res.status} for ${url}`)
    }
    throw err
  }
  return (await res.json()) as T
}

function isBuildPhase(): boolean {
  return process.env.NEXT_PHASE === 'phase-production-build'
}

export async function getHomepageDestinations(): Promise<{
  limit: number
  destinations: PublicDestination[]
}> {
  return fetchBackendJson<{ limit: number; destinations: PublicDestination[] }>(
    '/api/public/homepage-destinations',
  )
}

export async function getDestinations(): Promise<PublicDestination[]> {
  const data = await fetchBackendJson<{ destinations: PublicDestination[] }>(
    '/api/public/destinations',
  )
  return data.destinations
}

export async function getDestination(slug: string): Promise<PublicDestination | null> {
  try {
    const data = await fetchBackendJson<{ destination: PublicDestination }>(
      `/api/public/destinations/${encodeURIComponent(slug)}`,
    )
    return data.destination
  } catch (err) {
    const status = (err as { status?: number }).status
    if (status === 404) {
      return null
    }
    throw err
  }
}

export async function getPackages(): Promise<PublicPackage[]> {
  const data = await fetchBackendJson<{ packages: PublicPackage[] }>('/api/public/packages')
  return data.packages
}

export async function getPackage(slug: string): Promise<PublicPackage | null> {
  try {
    const data = await fetchBackendJson<{ package: PublicPackage }>(
      `/api/public/packages/${encodeURIComponent(slug)}`,
    )
    return data.package
  } catch (err) {
    const status = (err as { status?: number }).status
    if (status === 404) return null
    throw err
  }
}

export interface PublicSiteSetting extends SiteSetting {
  logoUrl?: string | null
  updatedAt?: string | null
}

export async function getSiteSettings(): Promise<PublicSiteSetting> {
  try {
    const data = await fetchBackendJson<{ settings: PublicSiteSetting | null }>(
      '/api/public/site-settings',
    )
    return data.settings ?? DEFAULT_SITE_SETTINGS
  } catch (err) {
    if (isNextDynamicUsageError(err)) throw err
    if (isBuildPhase()) {
      console.warn(
        '[travel-data] Using default site settings during production build phase:',
        (err as Error).message,
      )
      return DEFAULT_SITE_SETTINGS
    }
    throw err
  }
}
