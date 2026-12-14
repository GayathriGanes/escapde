import { Router, type IRouter } from 'express'
import {
  EditorialChannel,
  EnquiryStatus,
  EnquiryType,
  Prisma,
  PublishingStatus,
} from '@prisma/client'
import { z } from 'zod'
import { prisma } from '../lib/prisma.js'
import { recordActivityLog } from '../lib/activityLog.js'
import { serializeEditorialPost } from '../lib/editorialPosts.js'
import { serializeDestination, serializePackageSections } from '../lib/serializers.js'
import { serializePublicSocialLinks } from '../lib/socialLinks.js'
import { readAllWebsiteContent } from '../lib/websiteContent.js'
import { loadMediaMapForDestinations } from './destinations.js'

const router: IRouter = Router()

const ENQUIRY_TYPE_MAP: Record<string, EnquiryType> = {
  general: EnquiryType.GENERAL,
  package: EnquiryType.PACKAGE,
  'custom-trip': EnquiryType.CUSTOM_TRIP,
  partnership: EnquiryType.PARTNERSHIP,
}

const optionalTrimmedString = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((val) => (val && val.length > 0 ? val : undefined))

const optionalTravellerCount = z.preprocess(
  (val) => {
    if (val === undefined || val === null || val === '') return undefined
    const n = typeof val === 'number' ? val : Number(val)
    return Number.isFinite(n) ? Math.trunc(n) : val
  },
  z.number().int().min(0).max(100).optional(),
)

const publicEnquirySchema = z.object({
  type: z.enum(['general', 'package', 'custom-trip', 'partnership'], {
    message: 'Invalid enquiry type.',
  }),
  name: z
    .string()
    .trim()
    .min(2, 'Please enter your full name.')
    .max(120, 'Name must be 120 characters or fewer.'),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .max(180)
    .email('Enter a valid email address.'),
  phone: z
    .string()
    .trim()
    .max(30)
    .regex(/^[+\d][\d\s()-]{7,24}$/, 'Enter a valid phone number.'),
  whatsapp: optionalTrimmedString(30),
  subject: optionalTrimmedString(160),
  message: optionalTrimmedString(4000),
  packageName: optionalTrimmedString(180),
  packageIdentifier: optionalTrimmedString(80),
  destination: optionalTrimmedString(250),
  preferredDate: optionalTrimmedString(40),
  adults: optionalTravellerCount,
  children: optionalTravellerCount,
  companyName: optionalTrimmedString(180),
  businessType: optionalTrimmedString(120),
  collaborationInterest: optionalTrimmedString(300),
  submissionToken: optionalTrimmedString(80),
  tripDetails: z.record(z.string().max(80), z.unknown()).optional(),
})

const DATE_ISO_REGEX = /^\d{4}-\d{2}-\d{2}$/

function sanitizePlainTextValue(value: unknown, maxLen = 2000): string {
  if (typeof value !== 'string') return ''
  return value
    .replace(/<[^>]*>/g, '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLen)
}

function parseOptionalBoundedInt(
  raw: unknown,
  min: number,
  max: number,
  fieldLabel: string,
): { value?: number; error?: string } {
  if (raw === undefined || raw === null || raw === '') return {}
  const num = typeof raw === 'number' ? raw : Number(String(raw).trim())
  if (!Number.isFinite(num) || !Number.isInteger(num) || num < min || num > max) {
    return { error: `${fieldLabel} must be a whole number between ${min} and ${max}.` }
  }
  return { value: num }
}

function normalizeAndValidateTripDetails(
  rawDetails: Record<string, unknown> | undefined,
  submissionToken?: string,
): {
  sanitized?: Record<string, unknown>
  errors: Record<string, string>
  derivedDestination?: string
  derivedPreferredDate?: string
  derivedAdults?: number
  derivedChildren?: number
  derivedMessage?: string
  hasDestinationOrFlexible: boolean
} {
  const errors: Record<string, string> = {}
  if (!rawDetails) {
    return {
      errors,
      hasDestinationOrFlexible: false,
    }
  }

  const sanitized: Record<string, unknown> = {}
  const selectedExperiences: string[] = []

  for (const [rawKey, rawVal] of Object.entries(rawDetails)) {
    const key = sanitizePlainTextValue(rawKey, 80)
    if (!key) continue

    if (key.startsWith('experience_')) {
      const active = rawVal === true || rawVal === 'true'
      if (active) {
        const expName = sanitizePlainTextValue(key.slice('experience_'.length), 80)
        if (expName) selectedExperiences.push(expName)
        sanitized[key] = 'true'
      }
      continue
    }

    if (typeof rawVal === 'boolean') {
      if (rawVal) sanitized[key] = 'true'
    } else if (typeof rawVal === 'number') {
      if (Number.isFinite(rawVal)) sanitized[key] = rawVal
    } else if (typeof rawVal === 'string') {
      const cleaned = sanitizePlainTextValue(rawVal, 2000)
      if (cleaned) sanitized[key] = cleaned
    } else if (Array.isArray(rawVal)) {
      const cleanedArr = rawVal
        .map((v) => sanitizePlainTextValue(v, 120))
        .filter(Boolean)
      if (cleanedArr.length > 0) sanitized[key] = cleanedArr
    }
  }

  if (selectedExperiences.length > 0) {
    sanitized.experiences = Array.from(new Set(selectedExperiences))
  }
  if (submissionToken) {
    sanitized._submissionToken = submissionToken
  }

  const flexibleDest = sanitized.flexibleDestination === 'true'
  const destStr = typeof sanitized.destination === 'string' ? sanitized.destination : ''
  const hasDestinationOrFlexible = Boolean(destStr || flexibleDest)

  const departureDate =
    typeof sanitized.departureDate === 'string' ? sanitized.departureDate : ''
  const returnDate = typeof sanitized.returnDate === 'string' ? sanitized.returnDate : ''

  if (departureDate && !DATE_ISO_REGEX.test(departureDate)) {
    errors.departureDate = 'Departure date must use YYYY-MM-DD format.'
  }
  if (returnDate && !DATE_ISO_REGEX.test(returnDate)) {
    errors.returnDate = 'Return date must use YYYY-MM-DD format.'
  }
  if (
    departureDate &&
    returnDate &&
    DATE_ISO_REGEX.test(departureDate) &&
    DATE_ISO_REGEX.test(returnDate) &&
    returnDate < departureDate
  ) {
    errors.returnDate = 'Return date cannot be earlier than departure date.'
  }

  const daysParsed = parseOptionalBoundedInt(sanitized.days, 1, 365, 'Number of travel days')
  if (daysParsed.error) errors.days = daysParsed.error
  const adultsParsed = parseOptionalBoundedInt(sanitized.adults, 0, 100, 'Adults')
  if (adultsParsed.error) errors.adults = adultsParsed.error
  const childrenParsed = parseOptionalBoundedInt(sanitized.children, 0, 100, 'Children')
  if (childrenParsed.error) errors.children = childrenParsed.error
  const roomsParsed = parseOptionalBoundedInt(sanitized.rooms, 0, 50, 'Rooms')
  if (roomsParsed.error) errors.rooms = roomsParsed.error

  if (sanitized.budget !== undefined && sanitized.budget !== '') {
    const budgetNum = Number(String(sanitized.budget).trim())
    if (!Number.isFinite(budgetNum) || budgetNum < 0 || budgetNum > 1000000000) {
      errors.budget = 'Estimated budget must be a valid non-negative number.'
    }
  }

  const derivedPreferredDate =
    departureDate && returnDate
      ? `${departureDate} to ${returnDate}`
      : departureDate || (sanitized.flexibleDates === 'true' ? 'Flexible dates' : undefined)

  return {
    sanitized,
    errors,
    derivedDestination: destStr || (flexibleDest ? 'Flexible — Inspire me' : undefined),
    derivedPreferredDate,
    derivedAdults: adultsParsed.value,
    derivedChildren: childrenParsed.value,
    derivedMessage:
      typeof sanitized.requirements === 'string' ? sanitized.requirements : undefined,
    hasDestinationOrFlexible,
  }
}

function extractClientIp(req: {
  ip?: string
  headers: Record<string, string | string[] | undefined>
}): string | null {
  const forwarded = req.headers['x-forwarded-for']
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim()
  }
  return req.ip || null
}

const publicDestinationInclude = {
  heroImage: true,
  createdBy: { select: { id: true, name: true, email: true } },
  updatedBy: { select: { id: true, name: true, email: true } },
  packages: {
    where: { status: PublishingStatus.PUBLISHED },
    select: {
      id: true,
      title: true,
      slug: true,
      identifier: true,
      days: true,
      nights: true,
      status: true,
      collection: true,
      startingPrice: true,
      showPrice: true,
      isEnquiryOnlyPrice: true,
      priceBasis: true,
      accommodationCategory: true,
      featured: true,
      coverImage: true,
    },
    orderBy: [{ featured: 'desc' as const }, { title: 'asc' as const }],
  },
  _count: {
    select: { packages: true },
  },
}

router.get('/homepage-destinations', async (_req, res) => {
  try {
    const settings = await prisma.websiteSetting.findUnique({
      where: { id: 'site-settings' },
      select: { homePageDestinationLimit: true },
    })
    const limit = settings?.homePageDestinationLimit ?? 6

    const destinations = await prisma.destination.findMany({
      where: {
        status: PublishingStatus.PUBLISHED,
        addToHomePage: true,
        homePageVisible: true,
      },
      include: publicDestinationInclude,
      orderBy: [{ homePageOrder: 'asc' }, { name: 'asc' }],
      take: limit,
    })

    const mediaMap = await loadMediaMapForDestinations(destinations)
    res.json({
      limit,
      destinations: destinations.map((d) => serializeDestination(d, mediaMap)),
    })
  } catch (err) {
    console.error('[Public] Homepage destinations error:', err)
    res.status(500).json({ error: 'Failed to retrieve homepage destinations.' })
  }
})

router.get('/destinations', async (_req, res) => {
  try {
    const destinations = await prisma.destination.findMany({
      where: { status: PublishingStatus.PUBLISHED },
      include: publicDestinationInclude,
      orderBy: [{ name: 'asc' }],
    })

    const mediaMap = await loadMediaMapForDestinations(destinations)
    res.json({
      destinations: destinations.map((d) => serializeDestination(d, mediaMap)),
    })
  } catch (err) {
    console.error('[Public] Destinations list error:', err)
    res.status(500).json({ error: 'Failed to retrieve published destinations.' })
  }
})

router.get('/destinations/:slug', async (req, res) => {
  try {
    const dest = await prisma.destination.findFirst({
      where: {
        slug: req.params.slug,
        status: PublishingStatus.PUBLISHED,
      },
      include: publicDestinationInclude,
    })

    if (!dest) {
      res.status(404).json({ error: 'Destination not found.' })
      return
    }

    const mediaMap = await loadMediaMapForDestinations([dest])
    res.json({ destination: serializeDestination(dest, mediaMap) })
  } catch (err) {
    console.error('[Public] Destination detail error:', err)
    res.status(500).json({ error: 'Failed to retrieve destination details.' })
  }
})

function serializePublicPackage(pkg: {
  id: string
  title: string
  slug: string
  identifier: string
  travelType: { toLowerCase: () => string }
  collection: { toLowerCase: () => string }
  priceBasis: { toLowerCase: () => string }
  accommodationCategory: { toLowerCase: () => string }
  showPrice: boolean
  startingPrice: unknown
  highlights: unknown
  inclusions: unknown
  exclusions: unknown
  importantNotes: unknown
  accommodation: unknown
  packageSections: unknown
  destination?: { type: { toLowerCase: () => string } } | null
  [key: string]: unknown
}) {
  const visibleSections = serializePackageSections(pkg).filter((s) => s.visible !== false)
  const visibleTypes = new Set(visibleSections.map((s) => s.sectionType))

  return {
    ...pkg,
    travelType: pkg.travelType.toLowerCase(),
    collection: pkg.collection.toLowerCase(),
    priceBasis: pkg.priceBasis.toLowerCase().replace('_', '-'),
    accommodationCategory: pkg.accommodationCategory.toLowerCase(),
    showPrice: pkg.showPrice,
    startingPrice: pkg.showPrice && pkg.startingPrice ? Number(pkg.startingPrice) : null,
    highlights: visibleTypes.has('highlights') ? pkg.highlights : [],
    inclusions: visibleTypes.has('inclusions') ? pkg.inclusions : [],
    exclusions: visibleTypes.has('exclusions') ? pkg.exclusions : [],
    importantNotes: visibleTypes.has('notes') ? pkg.importantNotes : [],
    accommodation: visibleTypes.has('accommodation') ? pkg.accommodation : [],
    packageSections: visibleSections,
    destination: pkg.destination
      ? {
          ...pkg.destination,
          type: pkg.destination.type.toLowerCase(),
        }
      : null,
  }
}

router.get('/packages', async (_req, res) => {
  try {
    const packages = await prisma.package.findMany({
      where: { status: PublishingStatus.PUBLISHED },
      include: {
        destination: {
          include: { heroImage: true },
        },
        coverImage: true,
      },
      orderBy: [{ featured: 'desc' }, { title: 'asc' }],
    })

    res.json({
      packages: packages.map(serializePublicPackage),
    })
  } catch (err) {
    console.error('[Public] Packages list error:', err)
    res.status(500).json({ error: 'Failed to retrieve packages.' })
  }
})

router.get('/packages/:slug', async (req, res) => {
  try {
    const pkg = await prisma.package.findFirst({
      where: {
        slug: req.params.slug,
        status: PublishingStatus.PUBLISHED,
      },
      include: {
        destination: {
          include: { heroImage: true },
        },
        coverImage: true,
      },
    })

    if (!pkg) {
      res.status(404).json({ error: 'Package not found.' })
      return
    }

    res.json({
      package: serializePublicPackage(pkg),
    })
  } catch (err) {
    console.error('[Public] Package detail error:', err)
    res.status(500).json({ error: 'Failed to retrieve package.' })
  }
})

router.get('/site-settings', async (_req, res) => {
  try {
    const settings = await prisma.websiteSetting.findUnique({
      where: { id: 'site-settings' },
    })
    res.setHeader('Cache-Control', 'no-store')
    if (!settings) {
      res.json({ settings: null })
      return
    }
    res.json({
      settings: {
        id: settings.id,
        brandName: settings.brandName,
        tagline: settings.tagline,
        phone: settings.phone,
        email: settings.email,
        instagram: settings.instagram,
        address: settings.address,
        whatsapp: settings.whatsapp,
        businessHours: settings.businessHours,
        logoUrl: settings.logoUrl,
        faviconUrl: settings.faviconUrl,
        defaultSeoTitle: settings.defaultSeoTitle,
        defaultSeoDescription: settings.defaultSeoDescription,
        homePageDestinationLimit: settings.homePageDestinationLimit,
        socialLinks: serializePublicSocialLinks(settings.socialLinks),
        updatedAt: settings.updatedAt,
      },
    })
  } catch (err) {
    console.error('[Public] Site settings error:', err)
    res.status(500).json({ error: 'Failed to retrieve site settings.' })
  }
})

router.get('/website-content', async (_req, res) => {
  try {
    const content = await readAllWebsiteContent({ initializeMissing: false })
    res.setHeader('Cache-Control', 'no-store')
    res.json({
      hero: content.hero,
      about: content.aboutPublished,
      testimonials: content.testimonials.filter((item) => item.published && item.visible),
      faqs: content.faqs.filter((item) => item.published),
      updatedAt: content.updatedAt,
    })
  } catch (err) {
    console.error('[Public] Website content error:', err)
    res.status(500).json({ error: 'Failed to retrieve website content.' })
  }
})

async function handlePublicEditorialList(channel: EditorialChannel) {
  const posts = await prisma.editorialPost.findMany({
    where: {
      channel,
      status: PublishingStatus.PUBLISHED,
      visible: true,
    },
    include: { coverMedia: true },
    orderBy: [{ publishedAt: 'desc' }, { createdAt: 'desc' }],
  })
  return posts.map(serializeEditorialPost)
}

async function handlePublicEditorialDetail(channel: EditorialChannel, slug: string) {
  const post = await prisma.editorialPost.findFirst({
    where: {
      channel,
      slug,
      status: PublishingStatus.PUBLISHED,
      visible: true,
    },
    include: { coverMedia: true },
  })
  return post ? serializeEditorialPost(post) : null
}

router.get('/journals', async (_req, res) => {
  try {
    const journals = await handlePublicEditorialList(EditorialChannel.JOURNAL)
    res.setHeader('Cache-Control', 'no-store')
    res.json({ journals })
  } catch (err) {
    console.error('[Public] Journals list error:', err)
    res.status(500).json({ error: 'Failed to retrieve journals.' })
  }
})

router.get('/journals/:slug', async (req, res) => {
  try {
    const journal = await handlePublicEditorialDetail(EditorialChannel.JOURNAL, req.params.slug)
    if (!journal) {
      res.status(404).json({ error: 'Journal article not found.' })
      return
    }
    res.setHeader('Cache-Control', 'no-store')
    res.json({ journal })
  } catch (err) {
    console.error('[Public] Journal detail error:', err)
    res.status(500).json({ error: 'Failed to retrieve journal article.' })
  }
})

router.get('/travelogram', async (_req, res) => {
  try {
    const stories = await handlePublicEditorialList(EditorialChannel.TRAVELOGRAM)
    res.setHeader('Cache-Control', 'no-store')
    res.json({ stories })
  } catch (err) {
    console.error('[Public] Travelogram list error:', err)
    res.status(500).json({ error: 'Failed to retrieve Travelogram stories.' })
  }
})

router.get('/travelogram/:slug', async (req, res) => {
  try {
    const story = await handlePublicEditorialDetail(EditorialChannel.TRAVELOGRAM, req.params.slug)
    if (!story) {
      res.status(404).json({ error: 'Travelogram story not found.' })
      return
    }
    res.setHeader('Cache-Control', 'no-store')
    res.json({ story })
  } catch (err) {
    console.error('[Public] Travelogram detail error:', err)
    res.status(500).json({ error: 'Failed to retrieve Travelogram story.' })
  }
})

router.post('/enquiries', async (req, res) => {
  try {
    const parsed = publicEnquirySchema.safeParse(req.body)
    if (!parsed.success) {
      const errors: Record<string, string> = {}
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] || 'form')
        if (!errors[key]) {
          errors[key] = issue.message
        }
      }
      res.status(400).json({
        error: 'Please correct the highlighted fields.',
        errors,
      })
      return
    }

    const input = parsed.data
    const cleanName = sanitizePlainTextValue(input.name, 120)
    const cleanMessage = input.message ? sanitizePlainTextValue(input.message, 4000) : undefined
    const cleanDestination = input.destination
      ? sanitizePlainTextValue(input.destination, 250)
      : undefined
    const cleanSubject = input.subject ? sanitizePlainTextValue(input.subject, 160) : undefined
    const cleanPreferredDate = input.preferredDate
      ? sanitizePlainTextValue(input.preferredDate, 40)
      : undefined

    if (cleanName.length < 2) {
      res.status(400).json({
        error: 'Please correct the highlighted fields.',
        errors: { name: 'Please enter your full name.' },
      })
      return
    }

    if (input.whatsapp && !/^[+\d][\d\s()-]{7,24}$/.test(input.whatsapp)) {
      res.status(400).json({
        error: 'Please correct the highlighted fields.',
        errors: { whatsapp: 'Enter a valid WhatsApp number.' },
      })
      return
    }

    if (input.type !== 'custom-trip' && !cleanMessage) {
      res.status(400).json({
        error: 'Please correct the highlighted fields.',
        errors: { message: 'Please enter a message or enquiry details.' },
      })
      return
    }

    let safeTripDetails: Prisma.InputJsonValue | undefined
    let normalizedDetails: ReturnType<typeof normalizeAndValidateTripDetails> | null = null
    if (input.tripDetails) {
      const serialized = JSON.stringify(input.tripDetails)
      if (serialized.length > 12000) {
        res.status(400).json({ error: 'Trip details exceed the allowed size.' })
        return
      }
      normalizedDetails = normalizeAndValidateTripDetails(
        JSON.parse(serialized) as Record<string, unknown>,
        input.submissionToken,
      )
      if (Object.keys(normalizedDetails.errors).length > 0) {
        res.status(400).json({
          error: 'Please correct the highlighted trip planning fields.',
          errors: normalizedDetails.errors,
        })
        return
      }
      if (normalizedDetails.sanitized) {
        safeTripDetails = normalizedDetails.sanitized as Prisma.InputJsonValue
      }
    }

    const finalDestination = cleanDestination ?? normalizedDetails?.derivedDestination
    const finalPreferredDate = cleanPreferredDate ?? normalizedDetails?.derivedPreferredDate
    const finalAdults = input.adults ?? normalizedDetails?.derivedAdults
    const finalChildren = input.children ?? normalizedDetails?.derivedChildren
    const finalMessage = cleanMessage ?? normalizedDetails?.derivedMessage

    if (
      input.type === 'custom-trip' &&
      !finalDestination &&
      !normalizedDetails?.hasDestinationOrFlexible
    ) {
      res.status(400).json({
        error: 'Please choose a destination or select "I’m flexible — inspire me".',
        errors: { destination: 'Please enter a destination or select flexible destination.' },
      })
      return
    }

    // Prevent accidental duplicate submissions from repeated clicks or retries
    const duplicateWindowStart = new Date(Date.now() - 2 * 60 * 1000)
    const recentEnquiries = await prisma.enquiry.findMany({
      where: {
        email: input.email,
        phone: input.phone,
        type: ENQUIRY_TYPE_MAP[input.type],
        createdAt: { gte: duplicateWindowStart },
      },
      orderBy: { createdAt: 'desc' },
      take: 5,
    })

    const duplicateMatch = recentEnquiries.find((recent) => {
      const recentTrip =
        recent.tripDetails && typeof recent.tripDetails === 'object' && !Array.isArray(recent.tripDetails)
          ? (recent.tripDetails as Record<string, unknown>)
          : null
      if (input.submissionToken && recentTrip?._submissionToken === input.submissionToken) {
        return true
      }
      return (
        (recent.destination ?? null) === (finalDestination ?? null) &&
        (recent.preferredDate ?? null) === (finalPreferredDate ?? null) &&
        (recent.message ?? null) === (finalMessage ?? null) &&
        (recent.adults ?? null) === (finalAdults ?? null) &&
        (recent.children ?? null) === (finalChildren ?? null) &&
        (recent.packageIdentifier ?? null) === (input.packageIdentifier ?? null)
      )
    })

    if (duplicateMatch) {
      res.status(200).json({
        success: true,
        duplicatePrevented: true,
        message:
          'Your enquiry has already been received. Our team will review it and prepare the next steps.',
        enquiry: {
          id: duplicateMatch.id,
          type: input.type,
          status: duplicateMatch.status,
          customerId: duplicateMatch.customerId,
          createdAt: duplicateMatch.createdAt,
        },
      })
      return
    }

    const { enquiry, customer, isReturningCustomer } = await prisma.$transaction(async (tx) => {
      const existingCustomer = await tx.customer.findFirst({
        where: {
          OR: [{ email: input.email }, { phone: input.phone }],
        },
        orderBy: { createdAt: 'asc' },
      })

      let resolvedCustomer = existingCustomer
      if (existingCustomer) {
        const updateData: Prisma.CustomerUpdateInput = {}
        if (!existingCustomer.email) updateData.email = input.email
        if (!existingCustomer.phone) updateData.phone = input.phone
        if (input.whatsapp && !existingCustomer.whatsapp) updateData.whatsapp = input.whatsapp
        if (!existingCustomer.name?.trim()) updateData.name = cleanName
        if (safeTripDetails) {
          const prevPrefs =
            existingCustomer.preferences &&
            typeof existingCustomer.preferences === 'object' &&
            !Array.isArray(existingCustomer.preferences)
              ? (existingCustomer.preferences as Record<string, unknown>)
              : {}
          updateData.preferences = {
            ...prevPrefs,
            latestTripPlan: safeTripDetails,
          } as Prisma.InputJsonValue
        }
        if (Object.keys(updateData).length > 0) {
          resolvedCustomer = await tx.customer.update({
            where: { id: existingCustomer.id },
            data: updateData,
          })
        }
      } else {
        resolvedCustomer = await tx.customer.create({
          data: {
            name: cleanName,
            email: input.email,
            phone: input.phone,
            whatsapp: input.whatsapp ?? null,
            country: 'India',
            preferences: safeTripDetails
              ? ({ latestTripPlan: safeTripDetails } as Prisma.InputJsonValue)
              : undefined,
          },
        })
      }

      const createdEnquiry = await tx.enquiry.create({
        data: {
          type: ENQUIRY_TYPE_MAP[input.type],
          name: cleanName,
          email: input.email,
          phone: input.phone,
          whatsapp: input.whatsapp ?? null,
          subject:
            cleanSubject ??
            (input.type === 'custom-trip' ? 'Plan Your Trip Enquiry' : null),
          message: finalMessage ?? null,
          packageName: input.packageName ?? null,
          packageIdentifier: input.packageIdentifier ?? null,
          destination: finalDestination ?? null,
          preferredDate: finalPreferredDate ?? null,
          adults: finalAdults ?? null,
          children: finalChildren ?? null,
          companyName: input.companyName ? sanitizePlainTextValue(input.companyName, 180) : null,
          businessType: input.businessType ? sanitizePlainTextValue(input.businessType, 120) : null,
          collaborationInterest: input.collaborationInterest
            ? sanitizePlainTextValue(input.collaborationInterest, 300)
            : null,
          tripDetails: safeTripDetails ?? undefined,
          status: EnquiryStatus.NEW,
          customerId: resolvedCustomer!.id,
        },
      })

      return {
        enquiry: createdEnquiry,
        customer: resolvedCustomer!,
        isReturningCustomer: Boolean(existingCustomer),
      }
    })

    const sourceLabel = input.type === 'custom-trip' ? 'Plan Your Trip' : input.type

    await recordActivityLog({
      action: 'ENQUIRY_SUBMITTED',
      entityType: 'Enquiry',
      entityId: enquiry.id,
      description: `New ${sourceLabel} enquiry submitted by ${cleanName} (${input.email}).`,
      metadata: {
        source: sourceLabel,
        enquiryType: input.type,
        customerId: customer.id,
        isReturningCustomer,
        destination: finalDestination ?? null,
        preferredDate: finalPreferredDate ?? null,
        packageIdentifier: input.packageIdentifier ?? null,
      },
      ipAddress: extractClientIp(req),
    })

    res.status(201).json({
      success: true,
      message:
        'Your enquiry has been received. Our team will review it and prepare the next steps.',
      enquiry: {
        id: enquiry.id,
        type: input.type,
        status: enquiry.status,
        customerId: customer.id,
        createdAt: enquiry.createdAt,
      },
    })
  } catch (err) {
    console.error('[Public] Enquiry submission error:', err)
    res.status(500).json({
      error: 'We could not submit your enquiry. Please try again or contact us by phone or WhatsApp.',
    })
  }
})

export default router
