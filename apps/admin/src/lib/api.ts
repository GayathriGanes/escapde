export type PublishingStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED'
export type DestinationType = 'domestic' | 'international' | 'european'

export type DestinationSectionType =
  | 'attractions'
  | 'accommodation'
  | 'festivals'
  | 'experiences'
  | 'cuisine'
  | 'travel_tips'
  | 'seasonal_guide'
  | 'custom'

export type DestinationSectionLayout = 'grid' | 'cards' | 'list' | 'editorial' | 'timeline'

export interface ApiSectionCustomField {
  id: string
  label: string
  value: string
  visible: boolean
}

export interface ApiSectionItemFieldVisibility {
  location?: boolean
  websiteUrl?: boolean
  category?: boolean
  startDate?: boolean
  endDate?: boolean
  timing?: boolean
}

export interface ApiSectionItem {
  id: string
  title: string
  description: string
  imageId: string | null
  image?: ApiMedia | null
  location: string
  websiteUrl: string
  category: string
  startDate: string
  endDate: string
  timing: string
  visible: boolean
  fieldVisibility: ApiSectionItemFieldVisibility
  customFields: ApiSectionCustomField[]
}

export interface ApiPageSection {
  id: string
  sectionType: DestinationSectionType
  title: string
  subtitle: string
  showSubtitle: boolean
  description: string
  imageId: string | null
  image?: ApiMedia | null
  layout: DestinationSectionLayout
  visible: boolean
  order: number
  items: ApiSectionItem[]
}

export interface ApiUserRef {
  id: string
  name: string
  email: string
}

export interface ApiMedia {
  id: string
  filename: string
  mimeType: string
  filesize: number
  width?: number | null
  height?: number | null
  url: string
  alt: string
  createdAt?: string
}

export interface ApiGalleryItem {
  id: string
  mediaId: string
  image: ApiMedia
}

export interface ApiTextEntry {
  id: string
  text: string
}

export interface ApiAccommodationStay {
  id: string
  name: string
  category: string
  nights: number
  room: string
}

export interface ApiItineraryDay {
  id: string
  day: number
  title: string
  location: string
  description: string
  transfer: string | null
  meals: string[]
  activities: ApiTextEntry[]
  accommodation: string | null
  notes?: string | null
}

export interface ApiLinkedPackage {
  id: string
  title: string
  slug: string
  identifier: string
  days: number
  nights: number
  status: PublishingStatus
  collection: string
  startingPrice: number
  showPrice?: boolean
  isEnquiryOnlyPrice?: boolean
  priceBasis?: string
  accommodationCategory?: string
  coverImage?: ApiMedia | null
  destinationId?: string | null
  destinationName?: string | null
}

export type PackageSectionType =
  | 'highlights'
  | 'inclusions'
  | 'exclusions'
  | 'notes'
  | 'accommodation'
  | 'custom'

export interface ApiPackageSection {
  id: string
  sectionType: PackageSectionType
  kind: 'predefined' | 'custom'
  title: string
  visible: boolean
  order: number
  points: ApiTextEntry[]
}

export interface ApiPackage extends ApiLinkedPackage {
  travelType: 'domestic' | 'international'
  summary: string
  showPrice: boolean
  isEnquiryOnlyPrice: boolean
  priceBasis: 'per-person' | 'per-couple' | 'per-group'
  accommodationCategory: 'smart' | 'comfort' | 'premium'
  featured: boolean
  coverImageId: string | null
  coverImageFilename: string
  destination: { id: string; name: string; slug: string; status: PublishingStatus } | null
  highlights: ApiTextEntry[]
  inclusions: ApiTextEntry[]
  exclusions: ApiTextEntry[]
  importantNotes: ApiTextEntry[]
  accommodation: ApiAccommodationStay[]
  itinerary: ApiItineraryDay[]
  packageSections?: ApiPackageSection[]
  createdAt: string
  updatedAt: string
}

export interface PackageFormPayload {
  title: string
  slug: string
  identifier: string
  destinationId?: string | null
  travelType: 'domestic' | 'international'
  collection: string
  summary: string
  days: number
  nights: number
  startingPrice?: number | null
  showPrice: boolean
  isEnquiryOnlyPrice: boolean
  priceBasis: 'per-person' | 'per-couple' | 'per-group'
  accommodationCategory: 'smart' | 'comfort' | 'premium'
  featured?: boolean
  status: PublishingStatus
  coverImageId?: string | null
  highlights?: ApiTextEntry[]
  inclusions?: ApiTextEntry[]
  exclusions?: ApiTextEntry[]
  importantNotes?: ApiTextEntry[]
  accommodation?: ApiAccommodationStay[]
  itinerary?: ApiItineraryDay[]
  packageSections?: ApiPackageSection[]
}

export interface ApiDestination {
  id: string
  name: string
  slug: string
  type: DestinationType
  countryOrRegion: string
  category: string
  shortDescription: string
  introduction: string
  bestTime: string
  showBestTime: boolean
  recommendedDuration: string
  showRecommendedDuration: boolean
  featured: boolean
  addToHomePage: boolean
  homePageVisible: boolean
  homePageOrder: number
  tags: string[]
  showTags: boolean
  status: PublishingStatus
  heroImageId: string | null
  heroImage: ApiMedia | null
  gallery: ApiGalleryItem[]
  attractions: Array<{ id: string; name: string; description?: string }>
  travelTips: Array<{ id: string; text: string }>
  pageSections: ApiPageSection[]
  packages: ApiLinkedPackage[]
  packageCount: number
  createdById: string | null
  createdBy: ApiUserRef | null
  updatedById: string | null
  updatedBy: ApiUserRef | null
  createdAt: string
  updatedAt: string
}

export interface DestinationFormPayload {
  name: string
  slug: string
  countryOrRegion: string
  type: DestinationType
  shortDescription?: string | null
  introduction?: string | null
  heroImageId?: string | null
  gallery?: Array<{ id?: string; image: string }>
  bestTime?: string | null
  showBestTime?: boolean
  recommendedDuration?: string | null
  showRecommendedDuration?: boolean
  status: PublishingStatus
  tags?: string[]
  showTags?: boolean
  addToHomePage?: boolean
  packageIds?: string[]
  pageSections?: Array<{
    id: string
    sectionType: DestinationSectionType
    title: string
    subtitle: string
    showSubtitle: boolean
    description: string
    imageId: string | null
    layout: DestinationSectionLayout
    visible: boolean
    order: number
    items: Array<{
      id: string
      title: string
      description: string
      imageId: string | null
      location: string
      websiteUrl: string
      category: string
      startDate: string
      endDate: string
      timing: string
      visible: boolean
      fieldVisibility: ApiSectionItemFieldVisibility
      customFields: ApiSectionCustomField[]
    }>
  }>
}

export interface ApiActivityLog {
  id: string
  action: string
  entityType: string
  entityId: string | null
  description: string
  metadata?: unknown
  ipAddress: string
  performedBy: string
  performedByEmail: string | null
  createdAt: string
  isRealDbRecord: boolean
}

export type EnquiryStatus =
  | 'NEW'
  | 'ASSIGNED'
  | 'CONTACTED'
  | 'QUALIFIED'
  | 'QUOTATION_SENT'
  | 'FOLLOW_UP'
  | 'CONVERTED'
  | 'LOST'

export type EnquiryType = 'general' | 'package' | 'custom-trip' | 'partnership'

export interface ApiEnquiry {
  id: string
  type: EnquiryType
  sourceLabel?: string
  name: string
  email: string
  phone: string
  whatsapp: string | null
  subject: string | null
  message: string | null
  packageName: string | null
  packageIdentifier: string | null
  destination: string | null
  preferredDate: string | null
  adults: number | null
  children: number | null
  companyName: string | null
  businessType: string | null
  collaborationInterest: string | null
  tripDetails: Record<string, unknown> | null
  status: EnquiryStatus
  assignedTo: string
  assignedToId: string | null
  customerId: string | null
  customer?: {
    id: string
    name: string
    email: string | null
    phone: string | null
  } | null
  createdAt: string
  updatedAt: string
}

export interface ApiCustomer {
  id: string
  name: string
  email: string
  phone: string
  whatsapp: string | null
  city: string
  country: string
  preferences: string[]
  internalNotes: string
  totalEnquiries: number
  totalQuotations: number
  createdAt: string
  updatedAt: string
  recentEnquiries?: Array<{
    id: string
    type: string
    packageName: string | null
    destination: string | null
    preferredDate: string | null
    status: EnquiryStatus
    createdAt: string
  }>
}

export class ApiError extends Error {
  status: number
  details?: Record<string, unknown>

  constructor(message: string, status: number, details?: Record<string, unknown>) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.details = details
  }
}

async function apiFetch<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers || {}),
    },
    ...init,
  })

  const contentType = res.headers.get('content-type') || ''
  const data = contentType.includes('application/json') ? await res.json() : null

  if (!res.ok) {
    if (
      res.status === 401 &&
      typeof window !== 'undefined' &&
      window.location.pathname !== '/login' &&
      !window.location.pathname.startsWith('/accept-invitation')
    ) {
      localStorage.removeItem('escapde_admin_auth')
      window.dispatchEvent(new CustomEvent('escapde-auth-expired'))
      window.location.href = '/login'
    }
    throw new ApiError(
      data?.error || `Request failed with status ${res.status}`,
      res.status,
      data || undefined,
    )
  }

  return data as T
}

export type RbacModule =
  | 'dashboard'
  | 'destinations'
  | 'packages'
  | 'enquiries'
  | 'quotations'
  | 'customers'
  | 'follow_ups'
  | 'website_content'
  | 'website_settings'
  | 'media'
  | 'journals'
  | 'travelogram'
  | 'users'
  | 'roles'
  | 'activity_logs'

export type RbacAction =
  | 'view'
  | 'create'
  | 'edit'
  | 'delete'
  | 'publish'
  | 'export'
  | 'manage'

export type PermissionMap = Partial<Record<RbacModule, RbacAction[]>>

export interface RbacModuleDefinition {
  key: RbacModule
  label: string
  category: string
  description: string
  actions: RbacAction[]
}

export interface ApiAuthUser {
  id: string
  email: string
  name: string
  role: string
  isSuperAdmin: boolean
  rbacRole: {
    id: string
    name: string
    slug: string
    isSystem: boolean
  } | null
  permissions: PermissionMap
}

export const authApi = {
  login(email: string, password: string) {
    return apiFetch<{ user: ApiAuthUser }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    })
  },
  logout() {
    return apiFetch<{ success: boolean }>('/api/auth/logout', { method: 'POST' })
  },
  me() {
    return apiFetch<{ user: ApiAuthUser }>('/api/auth/me')
  },
  changePassword(currentPassword: string, newPassword: string) {
    return apiFetch<{ success: boolean }>('/api/auth/password', {
      method: 'PATCH',
      body: JSON.stringify({ currentPassword, newPassword }),
    })
  },
}

export const destinationsApi = {
  list(params?: { search?: string; country?: string; type?: string; status?: string }) {
    const query = new URLSearchParams()
    if (params?.search) query.set('search', params.search)
    if (params?.country && params.country !== 'all') query.set('country', params.country)
    if (params?.type && params.type !== 'all') query.set('type', params.type)
    if (params?.status && params.status !== 'ALL') query.set('status', params.status)
    const qs = query.toString()
    return apiFetch<{
      destinations: ApiDestination[]
      countries: string[]
      stats: {
        total: number
        published: number
        draft: number
        archived: number
        homePageSelected: number
      }
    }>(`/api/destinations${qs ? `?${qs}` : ''}`)
  },
  get(id: string) {
    return apiFetch<{ destination: ApiDestination }>(`/api/destinations/${id}`)
  },
  create(payload: DestinationFormPayload) {
    return apiFetch<{ destination: ApiDestination }>('/api/destinations', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },
  update(id: string, payload: Partial<DestinationFormPayload>) {
    return apiFetch<{ destination: ApiDestination }>(`/api/destinations/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    })
  },
  publish(id: string) {
    return apiFetch<{ destination: ApiDestination }>(`/api/destinations/${id}/publish`, {
      method: 'POST',
    })
  },
  archive(id: string) {
    return apiFetch<{ destination: ApiDestination }>(`/api/destinations/${id}/archive`, {
      method: 'POST',
    })
  },
  bulkArchive(ids: string[]) {
    return apiFetch<{ archivedCount: number; ids: string[] }>('/api/destinations/bulk-archive', {
      method: 'POST',
      body: JSON.stringify({ ids }),
    })
  },
  remove(id: string) {
    return apiFetch<{ success: boolean; deletedId: string }>(`/api/destinations/${id}`, {
      method: 'DELETE',
    })
  },
}

export const homepageDestinationsApi = {
  get() {
    return apiFetch<{
      limit: number
      selectedDestinations: ApiDestination[]
      eligibleDestinations: ApiDestination[]
    }>('/api/homepage-destinations')
  },
  add(destinationId: string) {
    return apiFetch<{ destination: ApiDestination }>('/api/homepage-destinations/add', {
      method: 'POST',
      body: JSON.stringify({ destinationId }),
    })
  },
  remove(destinationId: string) {
    return apiFetch<{ success: boolean; removedId: string }>('/api/homepage-destinations/remove', {
      method: 'POST',
      body: JSON.stringify({ destinationId }),
    })
  },
  reorder(orderedIds: string[]) {
    return apiFetch<{ success: boolean; orderedIds: string[] }>('/api/homepage-destinations/reorder', {
      method: 'PATCH',
      body: JSON.stringify({ orderedIds }),
    })
  },
  setVisibility(id: string, homePageVisible: boolean) {
    return apiFetch<{ destination: ApiDestination }>(`/api/homepage-destinations/${id}/visibility`, {
      method: 'PATCH',
      body: JSON.stringify({ homePageVisible }),
    })
  },
  setLimit(limit: number) {
    return apiFetch<{ limit: number }>('/api/homepage-destinations/limit', {
      method: 'PATCH',
      body: JSON.stringify({ limit }),
    })
  },
}

export const packagesApi = {
  list(params?: { search?: string; travelType?: string; collection?: string; status?: string }) {
    const query = new URLSearchParams()
    if (params?.search) query.set('search', params.search)
    if (params?.travelType && params.travelType !== 'all') query.set('travelType', params.travelType)
    if (params?.collection && params.collection !== 'all') query.set('collection', params.collection)
    if (params?.status && params.status !== 'ALL') query.set('status', params.status)
    const qs = query.toString()
    return apiFetch<{
      packages: ApiPackage[]
      stats: { total: number; published: number; draft: number; archived: number }
    }>(`/api/packages${qs ? `?${qs}` : ''}`)
  },
  get(id: string) {
    return apiFetch<{ package: ApiPackage }>(`/api/packages/${id}`)
  },
  create(payload: PackageFormPayload) {
    return apiFetch<{ package: ApiPackage }>('/api/packages', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },
  update(id: string, payload: Partial<PackageFormPayload>) {
    return apiFetch<{ package: ApiPackage }>(`/api/packages/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    })
  },
  publish(id: string) {
    return apiFetch<{ package: ApiPackage }>(`/api/packages/${id}/publish`, {
      method: 'POST',
    })
  },
  archive(id: string) {
    return apiFetch<{ package: ApiPackage }>(`/api/packages/${id}/archive`, {
      method: 'POST',
    })
  },
}

export interface ApiSocialLink {
  id: string
  platform: string
  name: string
  url: string
  icon: string
  enabled: boolean
  order: number
  isCustom: boolean
}

export interface ApiSiteSettings {
  id: string
  brandName: string
  tagline: string
  phone: string
  email: string
  instagram: string
  address: string
  whatsapp?: string | null
  businessHours?: string | null
  logoUrl?: string | null
  faviconUrl?: string | null
  defaultSeoTitle?: string | null
  defaultSeoDescription?: string | null
  homePageDestinationLimit: number
  socialLinks?: ApiSocialLink[]
  updatedAt: string
}

export const mediaApi = {
  list() {
    return apiFetch<{ media: ApiMedia[] }>('/api/media')
  },
  async uploadFile(file: File, alt?: string, purpose: 'general' | 'branding' = 'general') {
    const dataBase64 = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(String(reader.result || ''))
      reader.onerror = () => reject(new Error('Failed to read selected file.'))
      reader.readAsDataURL(file)
    })

    const lowerName = file.name.toLowerCase()
    const inferredMime =
      file.type ||
      (lowerName.endsWith('.svg')
        ? 'image/svg+xml'
        : lowerName.endsWith('.mp4')
          ? 'video/mp4'
          : lowerName.endsWith('.webm')
            ? 'video/webm'
            : lowerName.endsWith('.mov')
              ? 'video/quicktime'
              : 'image/jpeg')

    return apiFetch<{ media: ApiMedia }>('/api/media/upload', {
      method: 'POST',
      body: JSON.stringify({
        filename: file.name,
        mimeType: inferredMime,
        alt: alt?.trim() || file.name.replace(/\.[^.]+$/, ''),
        dataBase64,
        purpose,
      }),
    })
  },
  async uploadBrandingLogo(
    file: File,
    onProgress?: (percent: number) => void,
    alt?: string,
  ): Promise<{ media: ApiMedia }> {
    onProgress?.(10)
    const dataBase64 = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(String(reader.result || ''))
      reader.onerror = () => reject(new Error('Failed to read selected logo file.'))
      reader.readAsDataURL(file)
    })
    onProgress?.(25)

    const inferredMime =
      file.type || (file.name.toLowerCase().endsWith('.svg') ? 'image/svg+xml' : 'image/png')

    const payload = JSON.stringify({
      filename: file.name,
      mimeType: inferredMime,
      alt: alt?.trim() || 'Escapde Travels Logo',
      dataBase64,
      purpose: 'branding',
    })

    return new Promise<{ media: ApiMedia }>((resolve, reject) => {
      const xhr = new XMLHttpRequest()
      xhr.open('POST', '/api/media/upload')
      xhr.withCredentials = true
      xhr.setRequestHeader('Content-Type', 'application/json')

      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable && event.total > 0) {
          const uploadFraction = event.loaded / event.total
          onProgress?.(Math.min(85, Math.round(25 + uploadFraction * 60)))
        }
      }

      xhr.onload = () => {
        onProgress?.(95)
        let data: { media?: ApiMedia; error?: string } | null = null
        try {
          data = xhr.responseText ? JSON.parse(xhr.responseText) : null
        } catch {
          data = null
        }

        if (xhr.status >= 200 && xhr.status < 300 && data?.media) {
          onProgress?.(100)
          resolve({ media: data.media })
          return
        }

        if (xhr.status === 401 && typeof window !== 'undefined' && window.location.pathname !== '/login') {
          localStorage.removeItem('escapde_admin_auth')
          window.location.href = '/login'
        }

        reject(
          new ApiError(
            data?.error || `Logo upload failed with status ${xhr.status}`,
            xhr.status || 500,
            (data as Record<string, unknown>) || undefined,
          ),
        )
      }

      xhr.onerror = () => {
        reject(new ApiError('Network error while uploading logo.', 0))
      }

      xhr.send(payload)
    })
  },
}

export interface SiteSettingsUpdatePayload {
  logoUrl?: string | null
  brandName?: string
  tagline?: string
  phone?: string
  email?: string
  instagram?: string
  address?: string
  whatsapp?: string | null
  businessHours?: string | null
  defaultSeoTitle?: string | null
  defaultSeoDescription?: string | null
  homePageDestinationLimit?: number
  socialLinks?: ApiSocialLink[]
}

export const siteSettingsApi = {
  get() {
    return apiFetch<{ settings: ApiSiteSettings }>('/api/site-settings')
  },
  updateLogo(logoUrl: string | null) {
    return apiFetch<{ settings: ApiSiteSettings }>('/api/site-settings', {
      method: 'PATCH',
      body: JSON.stringify({ logoUrl }),
    })
  },
  update(payload: SiteSettingsUpdatePayload) {
    return apiFetch<{ settings: ApiSiteSettings }>('/api/site-settings', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    })
  },
}

export interface ApiHeroContent {
  eyebrow: string
  headline: string
  subheadline: string
  primaryCtaLabel: string
  primaryCtaHref: string
  secondaryCtaLabel: string
  secondaryCtaHref: string
  heroImageId: string | null
  heroImage: ApiMedia | null
}

export interface ApiHeroUpdatePayload {
  eyebrow: string
  headline: string
  subheadline: string
  primaryCtaLabel: string
  primaryCtaHref: string
  secondaryCtaLabel: string
  secondaryCtaHref: string
  heroImageId: string | null
}

export interface ApiTestimonialItem {
  id: string
  name: string
  content: string
  location: string
  trip: string
  rating: number
  imageId: string | null
  image: ApiMedia | null
  published: boolean
  visible: boolean
  order: number
}

export interface ApiTestimonialSaveItem {
  id?: string
  name: string
  content: string
  location?: string
  trip?: string
  rating?: number
  imageId?: string | null
  published: boolean
  visible: boolean
  order?: number
}

export interface ApiFaqItem {
  id: string
  question: string
  answer: string
  published: boolean
  order: number
}

export interface ApiFaqSaveItem {
  id?: string
  question: string
  answer: string
  published: boolean
  order?: number
}

export interface ApiAboutStoryParagraph {
  id: string
  text: string
  order: number
  visible: boolean
}

export interface ApiAboutApproachItem {
  id: string
  title: string
  description: string
  order: number
  visible: boolean
}

export interface ApiAboutServiceItem {
  id: string
  text: string
  order: number
  visible: boolean
}

export interface ApiAboutUsContent {
  hero: {
    eyebrow: string
    title: string
    copy: string
    heroImageId: string | null
    heroImage: ApiMedia | null
  }
  story: {
    visible: boolean
    eyebrow: string
    heading: string
    paragraphs: ApiAboutStoryParagraph[]
    imageId: string | null
    image: ApiMedia | null
  }
  approach: {
    visible: boolean
    eyebrow: string
    items: ApiAboutApproachItem[]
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
    items: ApiAboutServiceItem[]
    ctaVisible: boolean
    ctaLabel: string
    ctaHref: string
  }
}

export interface ApiAboutUsState {
  draft: ApiAboutUsContent
  published: ApiAboutUsContent
  hasUnpublishedChanges: boolean
  draftUpdatedAt: string | null
  publishedAt: string | null
}

export interface ApiAboutUsSavePayload {
  action: 'draft' | 'publish' | 'discard'
  hero?: {
    eyebrow: string
    title: string
    copy: string
    heroImageId: string | null
  }
  story?: {
    visible: boolean
    eyebrow: string
    heading: string
    paragraphs: ApiAboutStoryParagraph[]
    imageId: string | null
  }
  approach?: {
    visible: boolean
    eyebrow: string
    items: ApiAboutApproachItem[]
  }
  mission?: {
    visible: boolean
    eyebrow: string
    statement: string
    footnote: string
  }
  vision?: {
    visible: boolean
    eyebrow: string
    statement: string
    footnote: string
  }
  services?: {
    visible: boolean
    eyebrow: string
    items: ApiAboutServiceItem[]
    ctaVisible: boolean
    ctaLabel: string
    ctaHref: string
  }
}

export interface ApiWebsiteContentResponse {
  hero: ApiHeroContent
  defaultHeroImage: ApiMedia | null
  about: ApiAboutUsState
  testimonials: ApiTestimonialItem[]
  faqs: ApiFaqItem[]
  updatedAt: {
    hero: string | null
    about: string | null
    testimonials: string | null
    faq: string | null
  }
}

export const websiteContentApi = {
  get() {
    return apiFetch<ApiWebsiteContentResponse>('/api/website-content')
  },
  updateHero(payload: ApiHeroUpdatePayload) {
    return apiFetch<{ hero: ApiHeroContent; updatedAt: string }>('/api/website-content/hero', {
      method: 'PUT',
      body: JSON.stringify(payload),
    })
  },
  updateAbout(payload: ApiAboutUsSavePayload) {
    return apiFetch<{ about: ApiAboutUsState; updatedAt: string }>('/api/website-content/about', {
      method: 'PUT',
      body: JSON.stringify(payload),
    })
  },
  updateTestimonials(items: ApiTestimonialSaveItem[]) {
    return apiFetch<{ testimonials: ApiTestimonialItem[]; updatedAt: string }>(
      '/api/website-content/testimonials',
      {
        method: 'PUT',
        body: JSON.stringify({ items }),
      },
    )
  },
  updateFaqs(items: ApiFaqSaveItem[]) {
    return apiFetch<{ faqs: ApiFaqItem[]; updatedAt: string }>('/api/website-content/faq', {
      method: 'PUT',
      body: JSON.stringify({ items }),
    })
  },
}

export const enquiriesApi = {
  list(params?: { search?: string; status?: string; type?: string; page?: number; limit?: number }) {
    const query = new URLSearchParams()
    if (params?.search) query.set('search', params.search)
    if (params?.status && params.status !== 'all' && params.status !== 'ALL') {
      query.set('status', params.status)
    }
    if (params?.type && params.type !== 'all') query.set('type', params.type)
    if (params?.page) query.set('page', String(params.page))
    if (params?.limit) query.set('limit', String(params.limit))
    const qs = query.toString()
    return apiFetch<{
      enquiries: ApiEnquiry[]
      total: number
      page: number
      limit: number
      totalPages: number
      stats: {
        total: number
        byStatus: Record<EnquiryStatus, number>
      }
    }>(`/api/enquiries${qs ? `?${qs}` : ''}`)
  },
  get(id: string) {
    return apiFetch<{ enquiry: ApiEnquiry }>(`/api/enquiries/${id}`)
  },
  updateStatus(id: string, status: EnquiryStatus) {
    return apiFetch<{ enquiry: ApiEnquiry }>(`/api/enquiries/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    })
  },
  update(id: string, payload: { status?: EnquiryStatus; assignedToId?: string | null }) {
    return apiFetch<{ enquiry: ApiEnquiry }>(`/api/enquiries/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    })
  },
  remove(id: string) {
    return apiFetch<{ deleted: boolean; id: string }>(`/api/enquiries/${id}`, {
      method: 'DELETE',
    })
  },
  exportUrl: '/api/enquiries/export',
}

export const customersApi = {
  list(params?: { search?: string; page?: number; limit?: number }) {
    const query = new URLSearchParams()
    if (params?.search) query.set('search', params.search)
    if (params?.page) query.set('page', String(params.page))
    if (params?.limit) query.set('limit', String(params.limit))
    const qs = query.toString()
    return apiFetch<{
      customers: ApiCustomer[]
      total: number
      page: number
      limit: number
      totalPages: number
    }>(`/api/customers${qs ? `?${qs}` : ''}`)
  },
  get(id: string) {
    return apiFetch<{ customer: ApiCustomer }>(`/api/customers/${id}`)
  },
  exportUrl: '/api/customers/export',
}

export const activityLogsApi = {
  list(entityType?: string) {
    const qs = entityType ? `?entityType=${encodeURIComponent(entityType)}` : ''
    return apiFetch<{ logs: ApiActivityLog[] }>(`/api/activity-logs${qs}`)
  },
  exportUrl: '/api/activity-logs/export',
}

export type FollowUpStatus = 'PENDING' | 'COMPLETED' | 'OVERDUE'
export type FollowUpPriority = 'LOW' | 'MEDIUM' | 'HIGH'

export interface ApiFollowUp {
  id: string
  title: string
  dueDate: string
  priority: FollowUpPriority
  status: FollowUpStatus
  effectiveStatus: FollowUpStatus
  isOverdue: boolean
  notes: string
  enquiryId: string | null
  customerId: string | null
  customerName: string
  customerPhone: string
  enquiry?: {
    id: string
    name: string
    email: string
    phone: string
    packageName: string | null
    destination: string | null
    status: EnquiryStatus
  } | null
  customer?: {
    id: string
    name: string
    email: string | null
    phone: string | null
  } | null
  assignedTo: string
  createdAt: string
  updatedAt: string
}

export interface ApiFollowUpStats {
  total: number
  pending: number
  overdue: number
  completed: number
  highPriority: number
}

export interface FollowUpFormPayload {
  title: string
  dueDate: string
  priority: FollowUpPriority
  status?: FollowUpStatus
  notes?: string | null
  enquiryId?: string | null
  customerId?: string | null
}

export const followUpsApi = {
  list(params?: { status?: string; priority?: string; search?: string }) {
    const query = new URLSearchParams()
    if (params?.status && params.status !== 'all' && params.status !== 'ALL') {
      query.set('status', params.status)
    }
    if (params?.priority && params.priority !== 'all' && params.priority !== 'ALL') {
      query.set('priority', params.priority)
    }
    if (params?.search) {
      query.set('search', params.search)
    }
    const qs = query.toString()
    return apiFetch<{ followUps: ApiFollowUp[]; stats: ApiFollowUpStats }>(
      `/api/follow-ups${qs ? `?${qs}` : ''}`,
    )
  },
  create(payload: FollowUpFormPayload) {
    return apiFetch<{ followUp: ApiFollowUp }>('/api/follow-ups', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },
  update(id: string, payload: Partial<FollowUpFormPayload>) {
    return apiFetch<{ followUp: ApiFollowUp }>(`/api/follow-ups/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    })
  },
  remove(id: string) {
    return apiFetch<{ success: boolean }>(`/api/follow-ups/${id}`, {
      method: 'DELETE',
    })
  },
}

export interface ApiDashboardSummary {
  generatedAt: string
  destinations: {
    total: number
    published: number
    draft: number
    archived: number
    homePageSelected: number
    domestic: number
    international: number
  }
  packages: {
    total: number
    published: number
    draft: number
    archived: number
  }
  media: {
    total: number
  }
  enquiries: {
    total: number
    newCount: number
    activeCount: number
    byStatus: Record<EnquiryStatus, number>
  }
  customers: {
    total: number
  }
  followUps: {
    total: number
    pending: number
    overdue: number
    completed: number
  }
  recentEnquiries: ApiEnquiry[]
  upcomingFollowUps: Array<{
    id: string
    title: string
    dueDate: string
    priority: FollowUpPriority
    status: FollowUpStatus
    effectiveStatus: FollowUpStatus
    isOverdue: boolean
    notes: string | null
    customerName: string | null
    enquiryLabel: string | null
  }>
  activePackages: Array<{
    id: string
    title: string
    slug: string
    identifier: string
    travelType: string
    summary: string
    startingPrice: number
    showPrice: boolean
    days: number
    nights: number
    featured: boolean
  }>
  recentActivity: ApiActivityLog[]
}

export const dashboardApi = {
  summary() {
    return apiFetch<ApiDashboardSummary>('/api/dashboard/summary')
  },
}

export type EditorialChannel = 'journal' | 'travelogram'

export interface ApiEditorialPost {
  id: string
  channel: EditorialChannel
  title: string
  slug: string
  coverMediaId: string | null
  coverMedia: ApiMedia | null
  externalLink: string | null
  contentHtml: string
  subtitle?: string
  excerpt: string
  seoTitle: string | null
  seoDescription: string | null
  status: PublishingStatus
  visible: boolean
  publishedAt: string | null
  createdAt: string
  updatedAt: string
  createdBy?: ApiUserRef
  updatedBy?: ApiUserRef
}

export interface ApiEditorialListResponse {
  posts: ApiEditorialPost[]
  counts: {
    total: number
    published: number
    draft: number
    hidden: number
  }
}

export interface ApiEditorialSavePayload {
  title: string
  slug?: string
  coverMediaId?: string | null
  externalLink?: string | null
  excerpt?: string | null
  contentHtml: string
  seoTitle?: string | null
  seoDescription?: string | null
  status: PublishingStatus
  visible: boolean
}

function createEditorialApi(basePath: '/api/journals' | '/api/travelogram') {
  return {
    list(params?: { search?: string; status?: string; visibility?: string }) {
      const query = new URLSearchParams()
      if (params?.search?.trim()) query.set('search', params.search.trim())
      if (params?.status && params.status !== 'ALL') query.set('status', params.status)
      if (params?.visibility && params.visibility !== 'all') {
        query.set('visibility', params.visibility)
      }
      const qs = query.toString()
      return apiFetch<ApiEditorialListResponse>(`${basePath}${qs ? `?${qs}` : ''}`)
    },
    get(id: string) {
      return apiFetch<{ post: ApiEditorialPost }>(`${basePath}/${id}`)
    },
    create(payload: ApiEditorialSavePayload) {
      return apiFetch<{ post: ApiEditorialPost }>(basePath, {
        method: 'POST',
        body: JSON.stringify(payload),
      })
    },
    update(id: string, payload: Partial<ApiEditorialSavePayload>) {
      return apiFetch<{ post: ApiEditorialPost }>(`${basePath}/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      })
    },
    remove(id: string) {
      return apiFetch<{ deleted: boolean; id: string }>(`${basePath}/${id}`, {
        method: 'DELETE',
      })
    },
  }
}

export const journalsApi = createEditorialApi('/api/journals')
export const travelogramApi = createEditorialApi('/api/travelogram')

export interface ApiRole {
  id: string
  name: string
  slug: string
  description: string
  isSystem: boolean
  isEditable: boolean
  permissions: PermissionMap
  permissionCount: number
  userCount: number
  invitationCount: number
  createdAt: string
  updatedAt: string
}

export interface ApiUserDirectoryEntry {
  id: string
  entryType: 'user' | 'invitation'
  name: string
  email: string
  roleId: string | null
  roleName: string
  roleSlug: string | null
  isSystemRole: boolean
  accountStatus: 'ACTIVE' | 'INACTIVE' | 'PENDING_INVITE' | 'REVOKED' | 'EXPIRED'
  invitationStatus: 'DIRECT' | 'ACCEPTED' | 'PENDING' | 'REVOKED' | 'EXPIRED'
  isActive: boolean
  lastLoginAt: string | null
  invitedAt: string | null
  expiresAt: string | null
  acceptedAt: string | null
  createdAt: string
  updatedAt: string
  invitedBy: ApiUserRef | null
  activeSessionCount: number
}

export interface ApiInvitationEmailResult {
  configured: boolean
  sent: boolean
  provider: string | null
  notice: string
}

export interface ApiInvitationVerifyResponse {
  valid: boolean
  status?: 'INVALID' | 'ACCEPTED' | 'REVOKED' | 'EXPIRED' | 'ACCOUNT_EXISTS' | 'ERROR'
  error?: string
  invitation?: {
    id: string
    name: string
    email: string
    expiresAt: string
    role: {
      id: string
      name: string
      slug: string
      description: string | null
    }
  }
}

export const rolesApi = {
  list() {
    return apiFetch<{
      roles: ApiRole[]
      catalog: {
        modules: RbacModuleDefinition[]
        actions: RbacAction[]
      }
    }>('/api/roles')
  },
  get(id: string) {
    return apiFetch<{ role: ApiRole }>(`/api/roles/${id}`)
  },
  create(payload: { name: string; description?: string; permissions: PermissionMap }) {
    return apiFetch<{ role: ApiRole }>('/api/roles', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },
  update(id: string, payload: { name: string; description?: string; permissions: PermissionMap }) {
    return apiFetch<{ role: ApiRole }>(`/api/roles/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    })
  },
  duplicate(id: string, name?: string) {
    return apiFetch<{ role: ApiRole }>(`/api/roles/${id}/duplicate`, {
      method: 'POST',
      body: JSON.stringify(name ? { name } : {}),
    })
  },
  remove(id: string) {
    return apiFetch<{ deleted: boolean; id: string }>(`/api/roles/${id}`, {
      method: 'DELETE',
    })
  },
}

export const usersApi = {
  list(params?: {
    search?: string
    roleId?: string
    accountStatus?: string
    invitationStatus?: string
    page?: number
    limit?: number
  }) {
    const query = new URLSearchParams()
    if (params?.search?.trim()) query.set('search', params.search.trim())
    if (params?.roleId && params.roleId !== 'ALL') query.set('roleId', params.roleId)
    if (params?.accountStatus && params.accountStatus !== 'ALL') {
      query.set('accountStatus', params.accountStatus)
    }
    if (params?.invitationStatus && params.invitationStatus !== 'ALL') {
      query.set('invitationStatus', params.invitationStatus)
    }
    if (params?.page) query.set('page', String(params.page))
    if (params?.limit) query.set('limit', String(params.limit))
    const qs = query.toString()
    return apiFetch<{
      entries: ApiUserDirectoryEntry[]
      total: number
      page: number
      limit: number
      totalPages: number
      stats: {
        totalUsers: number
        activeUsers: number
        inactiveUsers: number
        pendingInvitations: number
        totalEntries: number
      }
      emailConfigured: boolean
    }>(`/api/users${qs ? `?${qs}` : ''}`)
  },
  get(id: string) {
    return apiFetch<{
      entry: ApiUserDirectoryEntry
      rolePermissions: PermissionMap
    }>(`/api/users/${id}`)
  },
  assignable() {
    return apiFetch<{
      users: Array<{ id: string; name: string; email: string; roleName: string }>
    }>('/api/users/assignable')
  },
  invite(payload: { name: string; email: string; roleId: string }) {
    return apiFetch<{
      entry: ApiUserDirectoryEntry
      acceptUrl: string
      emailResult: ApiInvitationEmailResult
    }>('/api/users/invite', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },
  update(id: string, payload: { name?: string; roleId?: string }) {
    return apiFetch<{ entry: ApiUserDirectoryEntry }>(`/api/users/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    })
  },
  activate(id: string) {
    return apiFetch<{ entry: ApiUserDirectoryEntry }>(`/api/users/${id}/activate`, {
      method: 'POST',
    })
  },
  deactivate(id: string) {
    return apiFetch<{ entry: ApiUserDirectoryEntry }>(`/api/users/${id}/deactivate`, {
      method: 'POST',
    })
  },
  resendInvitation(id: string) {
    return apiFetch<{
      entry: ApiUserDirectoryEntry
      acceptUrl: string
      emailResult: ApiInvitationEmailResult
    }>(`/api/users/${id}/resend-invitation`, {
      method: 'POST',
    })
  },
  revokeInvitation(id: string) {
    return apiFetch<{ entry: ApiUserDirectoryEntry }>(`/api/users/${id}/revoke-invitation`, {
      method: 'POST',
    })
  },
}

export const invitationsApi = {
  verify(token: string) {
    return apiFetch<ApiInvitationVerifyResponse>(
      `/api/auth/invitations/verify?token=${encodeURIComponent(token)}`,
    )
  },
  accept(payload: { token: string; name?: string; password: string }) {
    return apiFetch<{
      accepted: boolean
      user: { id: string; email: string; name: string; roleName: string }
    }>('/api/auth/invitations/accept', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },
}
