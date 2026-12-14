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

export type PublicPackageSectionType =
  | 'highlights'
  | 'inclusions'
  | 'exclusions'
  | 'notes'
  | 'accommodation'
  | 'custom'

export interface PublicPackageSection {
  id: string
  sectionType: PublicPackageSectionType
  kind: 'predefined' | 'custom'
  title: string
  visible: boolean
  order: number
  points: Array<{ id?: string | null; text: string }>
}

export interface PublicPackage extends Omit<Package, 'startingPrice' | 'destination'> {
  destination?: Package['destination'] | null
  startingPrice: number | null
  showPrice?: boolean
  packageSections?: PublicPackageSection[]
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

export interface PublicSocialLink {
  id: string
  platform: string
  name: string
  url: string
  icon: string
  order: number
}

export interface PublicSiteSetting extends SiteSetting {
  logoUrl?: string | null
  socialLinks?: PublicSocialLink[]
  updatedAt?: string | null
}

export interface PublicHeroContent {
  eyebrow: string
  headline: string
  subheadline: string
  primaryCtaLabel: string
  primaryCtaHref: string
  secondaryCtaLabel: string
  secondaryCtaHref: string
  heroImageId: string | null
  heroImage: Media | null
}

export interface PublicTestimonialItem {
  id: string
  name: string
  content: string
  location: string
  trip: string
  rating: number
  imageId: string | null
  image: Media | null
  order: number
}

export interface PublicFaqItem {
  id: string
  question: string
  answer: string
  order: number
}

export interface PublicAboutUsContent {
  hero: {
    eyebrow: string
    title: string
    copy: string
    heroImageId: string | null
    heroImage: Media | null
  }
  story: {
    visible: boolean
    eyebrow: string
    heading: string
    paragraphs: Array<{ id: string; text: string; order: number; visible: boolean }>
    imageId: string | null
    image: Media | null
  }
  approach: {
    visible: boolean
    eyebrow: string
    items: Array<{ id: string; title: string; description: string; order: number; visible: boolean }>
  }
  mission: {
    visible: boolean
    eyebrow: string
    statement: string
    footnote: string
  }
  vision: {
    visible: boolean
    eyebrow: string
    statement: string
    footnote: string
  }
  services: {
    visible: boolean
    eyebrow: string
    items: Array<{ id: string; text: string; order: number; visible: boolean }>
    ctaVisible: boolean
    ctaLabel: string
    ctaHref: string
  }
}

export interface PublicWebsiteContent {
  hero: PublicHeroContent
  about: PublicAboutUsContent
  testimonials: PublicTestimonialItem[]
  faqs: PublicFaqItem[]
}

const DEFAULT_ABOUT_US_CONTENT: PublicAboutUsContent = {
  hero: {
    eyebrow: 'About Escapde',
    title: 'Travel planning should feel personal.',
    copy: 'At Escapde Travels, we believe every journey should be as unique as the traveller taking it.',
    heroImageId: null,
    heroImage: null,
  },
  story: {
    visible: true,
    eyebrow: 'Our story',
    heading: 'Understand the vision. Curate the right experiences.',
    paragraphs: [
      {
        id: 'story-p-1',
        text: 'We specialise in creating thoughtfully planned holidays, meaningful experiences, and seamless travel arrangements tailored to individual preferences, interests, and budgets.',
        order: 1,
        visible: true,
      },
      {
        id: 'story-p-2',
        text: 'From relaxing escapes and adventurous getaways to family holidays, romantic retreats, international explorations and corporate travel requirements, our role is to make planning easier from beginning to end.',
        order: 2,
        visible: true,
      },
    ],
    imageId: null,
    image: null,
  },
  approach: {
    visible: true,
    eyebrow: 'Our approach',
    items: [
      {
        id: 'approach-1',
        title: 'Listen',
        description: 'We begin with your priorities, pace and practical needs.',
        order: 1,
        visible: true,
      },
      {
        id: 'approach-2',
        title: 'Curate',
        description: 'We shape the right route, stays and experiences around them.',
        order: 2,
        visible: true,
      },
      {
        id: 'approach-3',
        title: 'Support',
        description: 'We help coordinate the journey with clear, human communication.',
        order: 3,
        visible: true,
      },
    ],
  },
  mission: {
    visible: true,
    eyebrow: 'Proposed mission',
    statement: 'To make thoughtful, personalised travel planning easier and more human.',
    footnote: 'Editable proposed brand messaging, pending approval.',
  },
  vision: {
    visible: true,
    eyebrow: 'Proposed vision',
    statement: 'A future where every traveller can experience a journey that genuinely fits.',
    footnote: 'Editable proposed brand messaging, pending approval.',
  },
  services: {
    visible: true,
    eyebrow: 'Our services',
    items: [
      { id: 'service-1', text: 'Domestic and international holidays', order: 1, visible: true },
      { id: 'service-2', text: 'Corporate travel arrangements', order: 2, visible: true },
      { id: 'service-3', text: 'Accommodation and flights', order: 3, visible: true },
      { id: 'service-4', text: 'Visa assistance', order: 4, visible: true },
      { id: 'service-5', text: 'Transportation and transfers', order: 5, visible: true },
      { id: 'service-6', text: 'Activities and travel support', order: 6, visible: true },
    ],
    ctaVisible: true,
    ctaLabel: 'Plan your next journey',
    ctaHref: '/plan-your-trip',
  },
}

const DEFAULT_WEBSITE_CONTENT: PublicWebsiteContent = {
  hero: {
    eyebrow: 'Explore more. Experience more.',
    headline: 'Your Next Journey Begins Here.',
    subheadline:
      'Discover extraordinary destinations and thoughtfully curated travel experiences designed around your preferences, interests, and budget.',
    primaryCtaLabel: 'Explore destinations',
    primaryCtaHref: '/destinations',
    secondaryCtaLabel: 'Plan your trip',
    secondaryCtaHref: '/plan-your-trip',
    heroImageId: null,
    heroImage: null,
  },
  about: DEFAULT_ABOUT_US_CONTENT,
  testimonials: [],
  faqs: [],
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

export interface PublicEditorialPost {
  id: string
  channel: 'journal' | 'travelogram'
  title: string
  slug: string
  coverMediaId: string | null
  coverMedia: Media | null
  externalLink: string | null
  contentHtml: string
  subtitle?: string
  excerpt: string
  seoTitle: string | null
  seoDescription: string | null
  status: string
  visible: boolean
  publishedAt: string | null
  createdAt: string
  updatedAt: string
}

export function isEditorialVideoMedia(media?: Media | null): boolean {
  if (!media) return false
  if (media.mimeType && media.mimeType.toLowerCase().startsWith('video/')) return true
  const raw = (media.url || '').split('?')[0].toLowerCase()
  return raw.endsWith('.mp4') || raw.endsWith('.webm') || raw.endsWith('.mov')
}

export function resolvePublicMediaHref(rawUrl?: string | null): string | null {
  const trimmed = rawUrl?.trim()
  if (!trimmed) return null
  const apiOrigin = (process.env.NEXT_PUBLIC_API_URL || '').replace(/\/$/, '')
  if (apiOrigin && (trimmed.startsWith('/uploads/') || trimmed.startsWith('/api/media/file/'))) {
    return `${apiOrigin}${trimmed}`
  }
  return trimmed
}

export async function getWebsiteContent(): Promise<PublicWebsiteContent> {
  try {
    const data = await fetchBackendJson<Partial<PublicWebsiteContent>>('/api/public/website-content')
    return {
      hero: data.hero ?? DEFAULT_WEBSITE_CONTENT.hero,
      about: data.about ?? DEFAULT_WEBSITE_CONTENT.about,
      testimonials: Array.isArray(data.testimonials) ? data.testimonials : [],
      faqs: Array.isArray(data.faqs) ? data.faqs : [],
    }
  } catch (err) {
    if (isNextDynamicUsageError(err)) throw err
    if (isBuildPhase()) {
      console.warn(
        '[travel-data] Using default website content during production build phase:',
        (err as Error).message,
      )
      return DEFAULT_WEBSITE_CONTENT
    }
    throw err
  }
}

export async function getPublicJournals(): Promise<PublicEditorialPost[]> {
  try {
    const data = await fetchBackendJson<{ journals: PublicEditorialPost[] }>('/api/public/journals')
    return Array.isArray(data.journals) ? data.journals : []
  } catch (err) {
    if (isNextDynamicUsageError(err)) throw err
    if (isBuildPhase()) return []
    throw err
  }
}

export async function getPublicJournal(slug: string): Promise<PublicEditorialPost | null> {
  try {
    const data = await fetchBackendJson<{ journal: PublicEditorialPost | null }>(
      `/api/public/journals/${encodeURIComponent(slug)}`,
    )
    return data.journal ?? null
  } catch (err) {
    if (isNextDynamicUsageError(err)) throw err
    const status = (err as { status?: number }).status
    if (status === 404) return null
    if (isBuildPhase()) return null
    throw err
  }
}

export async function getPublicTravelogramPosts(): Promise<PublicEditorialPost[]> {
  try {
    const data = await fetchBackendJson<{ stories: PublicEditorialPost[] }>(
      '/api/public/travelogram',
    )
    return Array.isArray(data.stories) ? data.stories : []
  } catch (err) {
    if (isNextDynamicUsageError(err)) throw err
    if (isBuildPhase()) return []
    throw err
  }
}

export async function getPublicTravelogramPost(slug: string): Promise<PublicEditorialPost | null> {
  try {
    const data = await fetchBackendJson<{ story: PublicEditorialPost | null }>(
      `/api/public/travelogram/${encodeURIComponent(slug)}`,
    )
    return data.story ?? null
  } catch (err) {
    if (isNextDynamicUsageError(err)) throw err
    const status = (err as { status?: number }).status
    if (status === 404) return null
    if (isBuildPhase()) return null
    throw err
  }
}
