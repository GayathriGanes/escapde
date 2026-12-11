import type { Prisma } from '@prisma/client'
import { prisma } from './prisma.js'

export interface MediaAssetSummary {
  id: string
  filename: string
  mimeType: string
  filesize: number
  width: number | null
  height: number | null
  url: string
  alt: string
}

export interface HeroContentData {
  eyebrow: string
  headline: string
  subheadline: string
  primaryCtaLabel: string
  primaryCtaHref: string
  secondaryCtaLabel: string
  secondaryCtaHref: string
  heroImageId: string | null
  heroImage: MediaAssetSummary | null
}

export interface TestimonialItemData {
  id: string
  name: string
  content: string
  location: string
  trip: string
  rating: number
  imageId: string | null
  image: MediaAssetSummary | null
  published: boolean
  visible: boolean
  order: number
}

export interface FaqItemData {
  id: string
  question: string
  answer: string
  published: boolean
  order: number
}

export interface AboutStoryParagraph {
  id: string
  text: string
  order: number
  visible: boolean
}

export interface AboutApproachItem {
  id: string
  title: string
  description: string
  order: number
  visible: boolean
}

export interface AboutServiceItem {
  id: string
  text: string
  order: number
  visible: boolean
}

export interface AboutUsContentData {
  hero: {
    eyebrow: string
    title: string
    copy: string
    heroImageId: string | null
    heroImage: MediaAssetSummary | null
  }
  story: {
    visible: boolean
    eyebrow: string
    heading: string
    paragraphs: AboutStoryParagraph[]
    imageId: string | null
    image: MediaAssetSummary | null
  }
  approach: {
    visible: boolean
    eyebrow: string
    items: AboutApproachItem[]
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
    items: AboutServiceItem[]
    ctaVisible: boolean
    ctaLabel: string
    ctaHref: string
  }
}

export interface AboutUsState {
  draft: AboutUsContentData
  published: AboutUsContentData
  hasUnpublishedChanges: boolean
  draftUpdatedAt: string | null
  publishedAt: string | null
}

export const DEFAULT_HERO_CONTENT: Omit<HeroContentData, 'heroImage'> = {
  eyebrow: 'Explore more. Experience more.',
  headline: 'Your Next Journey Begins Here.',
  subheadline:
    'Discover extraordinary destinations and thoughtfully curated travel experiences designed around your preferences, interests, and budget.',
  primaryCtaLabel: 'Explore destinations',
  primaryCtaHref: '/destinations',
  secondaryCtaLabel: 'Plan your trip',
  secondaryCtaHref: '/plan-your-trip',
  heroImageId: null,
}

export const DEFAULT_ADMIN_FAQS: FaqItemData[] = [
  {
    id: 'faq-default-1',
    question: 'How does booking work with Escapde Travels?',
    answer:
      'After exploring our packages or submitting a custom enquiry, our travel specialist consults with you directly. We issue a formal itemized quotation and coordinate all confirmations with you.',
    published: false,
    order: 1,
  },
  {
    id: 'faq-default-2',
    question: 'Can I customize the existing packages?',
    answer:
      'Yes, every itinerary on our website can be extended, upgraded, or redesigned around your preferred dates, flights, and accommodation category.',
    published: false,
    order: 2,
  },
  {
    id: 'faq-default-3',
    question: 'Do packages include international flights and visas?',
    answer:
      'Our standard packages focus on land arrangements, scenic rail, accommodation and private transfers. However, we assist with flight suggestions and visa documentation support.',
    published: false,
    order: 3,
  },
]

export const DEFAULT_ABOUT_US_CONTENT: AboutUsContentData = {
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

function sanitizeText(value: unknown, fallback = '', maxLen = 2000): string {
  if (typeof value !== 'string') return fallback
  const cleaned = value
    .replace(/<[^>]*>/g, '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
  return cleaned.length > 0 ? cleaned.slice(0, maxLen) : fallback
}

function sanitizeHref(value: unknown, fallback: string): string {
  if (typeof value !== 'string') return fallback
  const trimmed = value.trim()
  if (!trimmed) return fallback
  if (/^(\/[a-zA-Z0-9\-_./?#=&]*|https?:\/\/|mailto:|tel:)/.test(trimmed)) {
    return trimmed.slice(0, 500)
  }
  return fallback
}

export async function loadMediaMapByIds(
  ids: Array<string | null | undefined>,
): Promise<Map<string, MediaAssetSummary>> {
  const uniqueIds = Array.from(
    new Set(ids.filter((id): id is string => typeof id === 'string' && id.trim().length > 0)),
  )
  if (uniqueIds.length === 0) return new Map()

  const mediaRecords = await prisma.media.findMany({
    where: { id: { in: uniqueIds } },
    select: {
      id: true,
      filename: true,
      mimeType: true,
      filesize: true,
      width: true,
      height: true,
      url: true,
      alt: true,
    },
  })

  return new Map(mediaRecords.map((m) => [m.id, m]))
}

export function normalizeHeroContent(
  raw: unknown,
  mediaMap: Map<string, MediaAssetSummary>,
): HeroContentData {
  const obj =
    raw && typeof raw === 'object' && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {}
  const heroImageId =
    typeof obj.heroImageId === 'string' && obj.heroImageId.trim().length > 0
      ? obj.heroImageId.trim()
      : null
  const resolvedMedia = heroImageId ? mediaMap.get(heroImageId) ?? null : null

  return {
    eyebrow: sanitizeText(obj.eyebrow, DEFAULT_HERO_CONTENT.eyebrow, 160),
    headline: sanitizeText(obj.headline, DEFAULT_HERO_CONTENT.headline, 240),
    subheadline: sanitizeText(obj.subheadline, DEFAULT_HERO_CONTENT.subheadline, 1000),
    primaryCtaLabel: sanitizeText(
      obj.primaryCtaLabel,
      DEFAULT_HERO_CONTENT.primaryCtaLabel,
      80,
    ),
    primaryCtaHref: sanitizeHref(obj.primaryCtaHref, DEFAULT_HERO_CONTENT.primaryCtaHref),
    secondaryCtaLabel: sanitizeText(
      obj.secondaryCtaLabel,
      DEFAULT_HERO_CONTENT.secondaryCtaLabel,
      80,
    ),
    secondaryCtaHref: sanitizeHref(obj.secondaryCtaHref, DEFAULT_HERO_CONTENT.secondaryCtaHref),
    heroImageId: resolvedMedia ? resolvedMedia.id : null,
    heroImage: resolvedMedia,
  }
}

export function normalizeTestimonials(
  raw: unknown,
  mediaMap: Map<string, MediaAssetSummary>,
): TestimonialItemData[] {
  const rawItems = Array.isArray(raw)
    ? raw
    : raw && typeof raw === 'object' && Array.isArray((raw as { items?: unknown[] }).items)
      ? (raw as { items: unknown[] }).items
      : []

  const normalized: TestimonialItemData[] = []

  for (let i = 0; i < rawItems.length; i++) {
    const item = rawItems[i]
    if (!item || typeof item !== 'object') continue
    const rec = item as Record<string, unknown>

    const name = sanitizeText(rec.name ?? rec.author, '', 120)
    const content = sanitizeText(rec.content ?? rec.quote, '', 2500)
    if (!name || !content) continue

    const ratingNum = Number(rec.rating)
    const rating =
      Number.isFinite(ratingNum) && ratingNum >= 1 && ratingNum <= 5
        ? Math.round(ratingNum)
        : 5

    const orderNum = Number(rec.order)
    const imageId =
      typeof rec.imageId === 'string' && rec.imageId.trim().length > 0 ? rec.imageId.trim() : null
    const resolvedImage = imageId ? mediaMap.get(imageId) ?? null : null

    normalized.push({
      id:
        typeof rec.id === 'string' && rec.id.trim().length > 0
          ? rec.id.trim()
          : `testimonial-${i + 1}`,
      name,
      content,
      location: sanitizeText(rec.location, '', 120),
      trip: sanitizeText(rec.trip, '', 160),
      rating,
      imageId: resolvedImage ? resolvedImage.id : null,
      image: resolvedImage,
      published: rec.published === true,
      visible: rec.visible !== false,
      order: Number.isFinite(orderNum) && orderNum > 0 ? Math.trunc(orderNum) : i + 1,
    })
  }

  return normalized
    .sort((a, b) => a.order - b.order)
    .map((item, idx) => ({ ...item, order: idx + 1 }))
}

export function normalizeFaqs(raw: unknown): FaqItemData[] {
  const rawItems = Array.isArray(raw)
    ? raw
    : raw && typeof raw === 'object' && Array.isArray((raw as { items?: unknown[] }).items)
      ? (raw as { items: unknown[] }).items
      : []

  const normalized: FaqItemData[] = []

  for (let i = 0; i < rawItems.length; i++) {
    const item = rawItems[i]
    if (!item || typeof item !== 'object') continue
    const rec = item as Record<string, unknown>

    const question = sanitizeText(rec.question, '', 400)
    const answer = sanitizeText(rec.answer, '', 4000)
    if (!question || !answer) continue

    const orderNum = Number(rec.order)
    normalized.push({
      id:
        typeof rec.id === 'string' && rec.id.trim().length > 0 ? rec.id.trim() : `faq-${i + 1}`,
      question,
      answer,
      published: rec.published === true,
      order: Number.isFinite(orderNum) && orderNum > 0 ? Math.trunc(orderNum) : i + 1,
    })
  }

  return normalized
    .sort((a, b) => a.order - b.order)
    .map((item, idx) => ({ ...item, order: idx + 1 }))
}

export function stripAboutMediaObjects(content: AboutUsContentData) {
  return {
    hero: {
      eyebrow: content.hero.eyebrow,
      title: content.hero.title,
      copy: content.hero.copy,
      heroImageId: content.hero.heroImageId,
    },
    story: {
      visible: content.story.visible,
      eyebrow: content.story.eyebrow,
      heading: content.story.heading,
      paragraphs: content.story.paragraphs,
      imageId: content.story.imageId,
    },
    approach: content.approach,
    mission: content.mission,
    vision: content.vision,
    services: content.services,
  }
}

export function normalizeAboutUsContent(
  raw: unknown,
  mediaMap: Map<string, MediaAssetSummary>,
): AboutUsContentData {
  const rec =
    raw && typeof raw === 'object' && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {}

  const rawHero =
    rec.hero && typeof rec.hero === 'object' ? (rec.hero as Record<string, unknown>) : {}
  const heroImageId =
    typeof rawHero.heroImageId === 'string' && rawHero.heroImageId.trim().length > 0
      ? rawHero.heroImageId.trim()
      : null
  const heroImage = heroImageId ? mediaMap.get(heroImageId) ?? null : null

  const rawStory =
    rec.story && typeof rec.story === 'object' ? (rec.story as Record<string, unknown>) : {}
  const storyImageId =
    typeof rawStory.imageId === 'string' && rawStory.imageId.trim().length > 0
      ? rawStory.imageId.trim()
      : null
  const storyImage = storyImageId ? mediaMap.get(storyImageId) ?? null : null

  const rawParagraphs = Array.isArray(rawStory.paragraphs)
    ? rawStory.paragraphs
    : DEFAULT_ABOUT_US_CONTENT.story.paragraphs
  const paragraphs: AboutStoryParagraph[] = rawParagraphs
    .map((p, idx) => {
      if (typeof p === 'string') {
        const text = sanitizeText(p, '', 3000)
        return text
          ? { id: `story-p-${idx + 1}`, text, order: idx + 1, visible: true }
          : null
      }
      if (!p || typeof p !== 'object') return null
      const obj = p as Record<string, unknown>
      const text = sanitizeText(obj.text, '', 3000)
      if (!text) return null
      const orderNum = Number(obj.order)
      return {
        id:
          typeof obj.id === 'string' && obj.id.trim().length > 0
            ? obj.id.trim()
            : `story-p-${idx + 1}`,
        text,
        order: Number.isFinite(orderNum) && orderNum > 0 ? Math.trunc(orderNum) : idx + 1,
        visible: obj.visible !== false,
      }
    })
    .filter((p): p is AboutStoryParagraph => Boolean(p))
    .sort((a, b) => a.order - b.order)
    .map((p, idx) => ({ ...p, order: idx + 1 }))

  const rawApproach =
    rec.approach && typeof rec.approach === 'object' ? (rec.approach as Record<string, unknown>) : {}
  const rawApproachItems = Array.isArray(rawApproach.items)
    ? rawApproach.items
    : DEFAULT_ABOUT_US_CONTENT.approach.items
  const approachItems: AboutApproachItem[] = rawApproachItems
    .map((item, idx) => {
      if (!item || typeof item !== 'object') return null
      const obj = item as Record<string, unknown>
      const title = sanitizeText(obj.title, '', 120)
      const description = sanitizeText(obj.description, '', 1000)
      if (!title) return null
      const orderNum = Number(obj.order)
      return {
        id:
          typeof obj.id === 'string' && obj.id.trim().length > 0
            ? obj.id.trim()
            : `approach-${idx + 1}`,
        title,
        description,
        order: Number.isFinite(orderNum) && orderNum > 0 ? Math.trunc(orderNum) : idx + 1,
        visible: obj.visible !== false,
      }
    })
    .filter((item): item is AboutApproachItem => Boolean(item))
    .sort((a, b) => a.order - b.order)
    .map((item, idx) => ({ ...item, order: idx + 1 }))

  const rawMission =
    rec.mission && typeof rec.mission === 'object' ? (rec.mission as Record<string, unknown>) : {}
  const rawVision =
    rec.vision && typeof rec.vision === 'object' ? (rec.vision as Record<string, unknown>) : {}
  const rawServices =
    rec.services && typeof rec.services === 'object' ? (rec.services as Record<string, unknown>) : {}
  const rawServiceItems = Array.isArray(rawServices.items)
    ? rawServices.items
    : DEFAULT_ABOUT_US_CONTENT.services.items
  const serviceItems: AboutServiceItem[] = rawServiceItems
    .map((item, idx) => {
      if (typeof item === 'string') {
        const text = sanitizeText(item, '', 200)
        return text ? { id: `service-${idx + 1}`, text, order: idx + 1, visible: true } : null
      }
      if (!item || typeof item !== 'object') return null
      const obj = item as Record<string, unknown>
      const text = sanitizeText(obj.text, '', 200)
      if (!text) return null
      const orderNum = Number(obj.order)
      return {
        id:
          typeof obj.id === 'string' && obj.id.trim().length > 0
            ? obj.id.trim()
            : `service-${idx + 1}`,
        text,
        order: Number.isFinite(orderNum) && orderNum > 0 ? Math.trunc(orderNum) : idx + 1,
        visible: obj.visible !== false,
      }
    })
    .filter((item): item is AboutServiceItem => Boolean(item))
    .sort((a, b) => a.order - b.order)
    .map((item, idx) => ({ ...item, order: idx + 1 }))

  return {
    hero: {
      eyebrow: sanitizeText(rawHero.eyebrow, DEFAULT_ABOUT_US_CONTENT.hero.eyebrow, 160),
      title: sanitizeText(rawHero.title, DEFAULT_ABOUT_US_CONTENT.hero.title, 240),
      copy: sanitizeText(rawHero.copy, DEFAULT_ABOUT_US_CONTENT.hero.copy, 1000),
      heroImageId: heroImage ? heroImage.id : null,
      heroImage,
    },
    story: {
      visible: rawStory.visible !== false,
      eyebrow: sanitizeText(rawStory.eyebrow, DEFAULT_ABOUT_US_CONTENT.story.eyebrow, 160),
      heading: sanitizeText(rawStory.heading, DEFAULT_ABOUT_US_CONTENT.story.heading, 240),
      paragraphs,
      imageId: storyImage ? storyImage.id : null,
      image: storyImage,
    },
    approach: {
      visible: rawApproach.visible !== false,
      eyebrow: sanitizeText(rawApproach.eyebrow, DEFAULT_ABOUT_US_CONTENT.approach.eyebrow, 160),
      items: approachItems,
    },
    mission: {
      visible: rawMission.visible !== false,
      eyebrow: sanitizeText(rawMission.eyebrow, DEFAULT_ABOUT_US_CONTENT.mission.eyebrow, 160),
      statement: sanitizeText(rawMission.statement, DEFAULT_ABOUT_US_CONTENT.mission.statement, 500),
      footnote:
        typeof rawMission.footnote === 'string'
          ? sanitizeText(rawMission.footnote, '', 240)
          : DEFAULT_ABOUT_US_CONTENT.mission.footnote,
    },
    vision: {
      visible: rawVision.visible !== false,
      eyebrow: sanitizeText(rawVision.eyebrow, DEFAULT_ABOUT_US_CONTENT.vision.eyebrow, 160),
      statement: sanitizeText(rawVision.statement, DEFAULT_ABOUT_US_CONTENT.vision.statement, 500),
      footnote:
        typeof rawVision.footnote === 'string'
          ? sanitizeText(rawVision.footnote, '', 240)
          : DEFAULT_ABOUT_US_CONTENT.vision.footnote,
    },
    services: {
      visible: rawServices.visible !== false,
      eyebrow: sanitizeText(rawServices.eyebrow, DEFAULT_ABOUT_US_CONTENT.services.eyebrow, 160),
      items: serviceItems,
      ctaVisible: rawServices.ctaVisible !== false,
      ctaLabel: sanitizeText(rawServices.ctaLabel, DEFAULT_ABOUT_US_CONTENT.services.ctaLabel, 100),
      ctaHref: sanitizeHref(rawServices.ctaHref, DEFAULT_ABOUT_US_CONTENT.services.ctaHref),
    },
  }
}

export async function getDefaultHeroFallbackMedia(): Promise<MediaAssetSummary | null> {
  const kerala = await prisma.destination.findFirst({
    where: {
      slug: 'kerala',
      heroImage: { isNot: null },
    },
    include: { heroImage: true },
  })
  if (kerala?.heroImage) {
    return kerala.heroImage
  }

  const featuredHome = await prisma.destination.findFirst({
    where: {
      status: 'PUBLISHED',
      homePageVisible: true,
      heroImage: { isNot: null },
    },
    orderBy: [{ homePageOrder: 'asc' }, { name: 'asc' }],
    include: { heroImage: true },
  })
  return featuredHome?.heroImage ?? null
}

export async function readAllWebsiteContent(options?: { initializeMissing?: boolean }) {
  const rows = await prisma.websiteContent.findMany({
    where: { sectionKey: { in: ['hero', 'about', 'testimonials', 'faq'] } },
  })
  const byKey = new Map(rows.map((r) => [r.sectionKey, r]))

  if (options?.initializeMissing) {
    if (!byKey.has('hero')) {
      const created = await prisma.websiteContent.upsert({
        where: { sectionKey: 'hero' },
        update: {},
        create: {
          sectionKey: 'hero',
          title: 'Hero Banner',
          contentJson: DEFAULT_HERO_CONTENT,
        },
      })
      byKey.set('hero', created)
    }
    if (!byKey.has('about')) {
      const initialStored = stripAboutMediaObjects(DEFAULT_ABOUT_US_CONTENT)
      const nowIso = new Date().toISOString()
      const created = await prisma.websiteContent.upsert({
        where: { sectionKey: 'about' },
        update: {},
        create: {
          sectionKey: 'about',
          title: 'About Us',
          contentJson: {
            draft: initialStored,
            published: initialStored,
            draftUpdatedAt: nowIso,
            publishedAt: nowIso,
          } as unknown as Prisma.InputJsonValue,
        },
      })
      byKey.set('about', created)
    }
    if (!byKey.has('testimonials')) {
      const created = await prisma.websiteContent.upsert({
        where: { sectionKey: 'testimonials' },
        update: {},
        create: {
          sectionKey: 'testimonials',
          title: 'Testimonials',
          contentJson: { items: [] },
        },
      })
      byKey.set('testimonials', created)
    }
    if (!byKey.has('faq')) {
      const created = await prisma.websiteContent.upsert({
        where: { sectionKey: 'faq' },
        update: {},
        create: {
          sectionKey: 'faq',
          title: 'FAQ Section',
          contentJson: { items: DEFAULT_ADMIN_FAQS } as unknown as Prisma.InputJsonValue,
        },
      })
      byKey.set('faq', created)
    }
  }

  const heroRow = byKey.get('hero')
  const aboutRow = byKey.get('about')
  const testimonialsRow = byKey.get('testimonials')
  const faqRow = byKey.get('faq')

  const rawHero = (heroRow?.contentJson ?? DEFAULT_HERO_CONTENT) as Record<string, unknown>
  const rawAboutContainer =
    aboutRow?.contentJson && typeof aboutRow.contentJson === 'object'
      ? (aboutRow.contentJson as Record<string, unknown>)
      : {}
  const rawAboutPublished =
    rawAboutContainer.published && typeof rawAboutContainer.published === 'object'
      ? (rawAboutContainer.published as Record<string, unknown>)
      : stripAboutMediaObjects(DEFAULT_ABOUT_US_CONTENT)
  const rawAboutDraft =
    rawAboutContainer.draft && typeof rawAboutContainer.draft === 'object'
      ? (rawAboutContainer.draft as Record<string, unknown>)
      : rawAboutPublished

  const rawTestimonialsList = Array.isArray(
    (testimonialsRow?.contentJson as { items?: unknown[] } | undefined)?.items,
  )
    ? ((testimonialsRow?.contentJson as { items: unknown[] }).items ?? [])
    : []

  const mediaIds: Array<string | null> = []
  if (typeof rawHero.heroImageId === 'string') {
    mediaIds.push(rawHero.heroImageId)
  }
  for (const snapshot of [rawAboutDraft, rawAboutPublished]) {
    const heroObj = (snapshot as { hero?: { heroImageId?: unknown } }).hero
    const storyObj = (snapshot as { story?: { imageId?: unknown } }).story
    if (typeof heroObj?.heroImageId === 'string') mediaIds.push(heroObj.heroImageId)
    if (typeof storyObj?.imageId === 'string') mediaIds.push(storyObj.imageId)
  }
  for (const item of rawTestimonialsList) {
    if (item && typeof item === 'object' && typeof (item as { imageId?: unknown }).imageId === 'string') {
      mediaIds.push((item as { imageId: string }).imageId)
    }
  }

  const [mediaMap, defaultHeroFallbackMedia] = await Promise.all([
    loadMediaMapByIds(mediaIds),
    getDefaultHeroFallbackMedia(),
  ])

  const hero = normalizeHeroContent(rawHero, mediaMap)
  const aboutDraft = normalizeAboutUsContent(rawAboutDraft, mediaMap)
  const aboutPublished = normalizeAboutUsContent(rawAboutPublished, mediaMap)
  const hasUnpublishedChanges =
    JSON.stringify(stripAboutMediaObjects(aboutDraft)) !==
    JSON.stringify(stripAboutMediaObjects(aboutPublished))

  const about: AboutUsState = {
    draft: aboutDraft,
    published: aboutPublished,
    hasUnpublishedChanges,
    draftUpdatedAt:
      typeof rawAboutContainer.draftUpdatedAt === 'string'
        ? rawAboutContainer.draftUpdatedAt
        : aboutRow?.updatedAt?.toISOString() ?? null,
    publishedAt:
      typeof rawAboutContainer.publishedAt === 'string'
        ? rawAboutContainer.publishedAt
        : aboutRow?.updatedAt?.toISOString() ?? null,
  }

  const testimonials = normalizeTestimonials(
    testimonialsRow?.contentJson ?? { items: [] },
    mediaMap,
  )
  const faqs = normalizeFaqs(faqRow?.contentJson ?? { items: [] })

  return {
    hero,
    defaultHeroImage: defaultHeroFallbackMedia,
    about,
    aboutPublished,
    testimonials,
    faqs,
    updatedAt: {
      hero: heroRow?.updatedAt ?? null,
      about: aboutRow?.updatedAt ?? null,
      testimonials: testimonialsRow?.updatedAt ?? null,
      faq: faqRow?.updatedAt ?? null,
    },
  }
}
