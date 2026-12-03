import type { Destination, DestinationType, Media, Package, User } from '@prisma/client'

export type DestinationTypeClient = 'domestic' | 'international' | 'european'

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

export interface DestinationCustomField {
  id: string
  label: string
  value: string
  visible: boolean
}

export interface DestinationSectionItemFieldVisibility {
  location?: boolean
  websiteUrl?: boolean
  category?: boolean
  startDate?: boolean
  endDate?: boolean
  timing?: boolean
}

export interface DestinationSectionItem {
  id: string
  title: string
  description?: string
  imageId?: string | null
  image?: Media | null
  location?: string
  websiteUrl?: string
  category?: string
  startDate?: string
  endDate?: string
  timing?: string
  visible: boolean
  fieldVisibility: DestinationSectionItemFieldVisibility
  customFields: DestinationCustomField[]
}

export interface DestinationPageSection {
  id: string
  sectionType: DestinationSectionType
  title: string
  subtitle?: string
  showSubtitle: boolean
  description?: string
  imageId?: string | null
  image?: Media | null
  layout: DestinationSectionLayout
  visible: boolean
  order: number
  items: DestinationSectionItem[]
}

export function mapDestinationTypeToClient(type: DestinationType): DestinationTypeClient {
  switch (type) {
    case 'DOMESTIC':
      return 'domestic'
    case 'EUROPEAN':
      return 'european'
    case 'INTERNATIONAL':
    default:
      return 'international'
  }
}

export function mapDestinationTypeFromClient(value: string): DestinationType {
  const normalized = value.trim().toLowerCase()
  if (normalized === 'domestic') return 'DOMESTIC'
  if (normalized === 'international') return 'INTERNATIONAL'
  if (
    normalized === 'european' ||
    normalized === 'european countries' ||
    normalized === 'european_countries'
  ) {
    return 'EUROPEAN'
  }
  throw new Error(`Invalid destination type: "${value}"`)
}

export interface GalleryEntryStored {
  id: string
  image: string
}

export type DestinationWithRelations = Destination & {
  heroImage: Media | null
  createdBy: Pick<User, 'id' | 'name' | 'email'> | null
  updatedBy: Pick<User, 'id' | 'name' | 'email'> | null
  packages?: Array<
    Pick<
      Package,
      | 'id'
      | 'title'
      | 'slug'
      | 'identifier'
      | 'days'
      | 'nights'
      | 'status'
      | 'collection'
      | 'startingPrice'
      | 'showPrice'
      | 'isEnquiryOnlyPrice'
      | 'priceBasis'
      | 'accommodationCategory'
    > & {
      coverImage?: Media | null
    }
  >
  _count?: {
    packages: number
  }
}

export function parseGalleryIds(gallery: unknown): GalleryEntryStored[] {
  if (!Array.isArray(gallery)) return []
  const result: GalleryEntryStored[] = []
  for (let i = 0; i < gallery.length; i++) {
    const entry = gallery[i]
    if (typeof entry === 'string' && entry.trim()) {
      result.push({ id: `gal-${i + 1}`, image: entry.trim() })
    } else if (entry && typeof entry === 'object') {
      const obj = entry as Record<string, unknown>
      const imageId =
        typeof obj.image === 'string'
          ? obj.image
          : obj.image && typeof obj.image === 'object' && typeof (obj.image as { id?: unknown }).id === 'string'
            ? (obj.image as { id: string }).id
            : typeof obj.mediaId === 'string'
              ? obj.mediaId
              : null
      if (imageId) {
        result.push({
          id: typeof obj.id === 'string' ? obj.id : `gal-${i + 1}`,
          image: imageId,
        })
      }
    }
  }
  return result
}

export function collectPageSectionMediaIds(pageSections: unknown): string[] {
  if (!Array.isArray(pageSections)) return []
  const ids: string[] = []
  for (const rawSection of pageSections) {
    if (!rawSection || typeof rawSection !== 'object') continue
    const sec = rawSection as Record<string, unknown>
    if (typeof sec.imageId === 'string' && sec.imageId.trim()) {
      ids.push(sec.imageId.trim())
    }
    if (Array.isArray(sec.items)) {
      for (const rawItem of sec.items) {
        if (!rawItem || typeof rawItem !== 'object') continue
        const item = rawItem as Record<string, unknown>
        if (typeof item.imageId === 'string' && item.imageId.trim()) {
          ids.push(item.imageId.trim())
        }
      }
    }
  }
  return ids
}

export function resolvePageSections(
  rawSections: unknown,
  mediaById: Map<string, Media>,
): DestinationPageSection[] {
  if (!Array.isArray(rawSections)) return []

  return rawSections
    .filter((sec): sec is Record<string, unknown> => Boolean(sec && typeof sec === 'object'))
    .map((sec, idx) => {
      const sectionImageId =
        typeof sec.imageId === 'string' && sec.imageId.trim() ? sec.imageId.trim() : null
      const itemsRaw = Array.isArray(sec.items) ? sec.items : []

      const items: DestinationSectionItem[] = itemsRaw
        .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
        .map((it, itemIdx) => {
          const itemImageId =
            typeof it.imageId === 'string' && it.imageId.trim() ? it.imageId.trim() : null
          const fvRaw =
            it.fieldVisibility && typeof it.fieldVisibility === 'object'
              ? (it.fieldVisibility as Record<string, unknown>)
              : {}
          const customRaw = Array.isArray(it.customFields) ? it.customFields : []

          return {
            id: typeof it.id === 'string' ? it.id : `item-${idx + 1}-${itemIdx + 1}`,
            title: typeof it.title === 'string' ? it.title : '',
            description: typeof it.description === 'string' ? it.description : '',
            imageId: itemImageId,
            image: itemImageId ? mediaById.get(itemImageId) ?? null : null,
            location: typeof it.location === 'string' ? it.location : '',
            websiteUrl: typeof it.websiteUrl === 'string' ? it.websiteUrl : '',
            category: typeof it.category === 'string' ? it.category : '',
            startDate: typeof it.startDate === 'string' ? it.startDate : '',
            endDate: typeof it.endDate === 'string' ? it.endDate : '',
            timing: typeof it.timing === 'string' ? it.timing : '',
            visible: it.visible !== false,
            fieldVisibility: {
              location: fvRaw.location !== false,
              websiteUrl: fvRaw.websiteUrl !== false,
              category: fvRaw.category !== false,
              startDate: fvRaw.startDate !== false,
              endDate: fvRaw.endDate !== false,
              timing: fvRaw.timing !== false,
            },
            customFields: customRaw
              .filter((cf): cf is Record<string, unknown> => Boolean(cf && typeof cf === 'object'))
              .map((cf, cfIdx) => ({
                id: typeof cf.id === 'string' ? cf.id : `cf-${cfIdx + 1}`,
                label: typeof cf.label === 'string' ? cf.label : '',
                value: typeof cf.value === 'string' ? cf.value : '',
                visible: cf.visible !== false,
              })),
          }
        })

      return {
        id: typeof sec.id === 'string' ? sec.id : `sec-${idx + 1}`,
        sectionType:
          (typeof sec.sectionType === 'string'
            ? sec.sectionType
            : 'custom') as DestinationSectionType,
        title: typeof sec.title === 'string' ? sec.title : '',
        subtitle: typeof sec.subtitle === 'string' ? sec.subtitle : '',
        showSubtitle: sec.showSubtitle !== false,
        description: typeof sec.description === 'string' ? sec.description : '',
        imageId: sectionImageId,
        image: sectionImageId ? mediaById.get(sectionImageId) ?? null : null,
        layout:
          (typeof sec.layout === 'string' ? sec.layout : 'grid') as DestinationSectionLayout,
        visible: sec.visible !== false,
        order: typeof sec.order === 'number' ? sec.order : idx + 1,
        items,
      }
    })
    .sort((a, b) => a.order - b.order)
}

export function serializeDestination(
  dest: DestinationWithRelations,
  mediaById: Map<string, Media>,
) {
  const galleryEntries = parseGalleryIds(dest.gallery)
  const resolvedGallery = galleryEntries
    .map((entry) => {
      const media = mediaById.get(entry.image)
      if (!media) return null
      return {
        id: entry.id,
        mediaId: media.id,
        image: media,
      }
    })
    .filter((item): item is NonNullable<typeof item> => item !== null)

  return {
    id: dest.id,
    name: dest.name,
    slug: dest.slug,
    type: mapDestinationTypeToClient(dest.type),
    countryOrRegion: dest.countryOrRegion,
    category: dest.category,
    shortDescription: dest.shortDescription ?? '',
    introduction: dest.introduction ?? '',
    bestTime: dest.bestTime ?? '',
    showBestTime: dest.showBestTime,
    recommendedDuration: dest.recommendedDuration ?? '',
    showRecommendedDuration: dest.showRecommendedDuration,
    featured: dest.featured,
    addToHomePage: dest.addToHomePage,
    homePageVisible: dest.homePageVisible,
    homePageOrder: dest.homePageOrder,
    tags: dest.tags ?? [],
    showTags: dest.showTags,
    status: dest.status,
    heroImageId: dest.heroImageId,
    heroImage: dest.heroImage,
    gallery: resolvedGallery,
    attractions: Array.isArray(dest.attractions) ? dest.attractions : [],
    travelTips: Array.isArray(dest.travelTips) ? dest.travelTips : [],
    pageSections: resolvePageSections(dest.pageSections, mediaById),
    packages: (dest.packages ?? []).map((pkg) => ({
      ...pkg,
      showPrice: pkg.showPrice,
      startingPrice: pkg.showPrice && pkg.startingPrice ? Number(pkg.startingPrice) : 0,
    })),
    packageCount: dest._count?.packages ?? dest.packages?.length ?? 0,
    createdById: dest.createdById,
    createdBy: dest.createdBy,
    updatedById: dest.updatedById,
    updatedBy: dest.updatedBy,
    createdAt: dest.createdAt.toISOString(),
    updatedAt: dest.updatedAt.toISOString(),
  }
}
