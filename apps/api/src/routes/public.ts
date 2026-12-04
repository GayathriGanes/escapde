import { Router, type IRouter } from 'express'
import { EnquiryStatus, EnquiryType, Prisma, PublishingStatus } from '@prisma/client'
import { z } from 'zod'
import { prisma } from '../lib/prisma.js'
import { recordActivityLog } from '../lib/activityLog.js'
import { serializeDestination } from '../lib/serializers.js'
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
  tripDetails: z.record(z.string().max(80), z.unknown()).optional(),
})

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
      coverImage: true,
    },
    orderBy: { title: 'asc' as const },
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
      orderBy: { title: 'asc' },
    })

    res.json({
      packages: packages.map((pkg) => ({
        ...pkg,
        travelType: pkg.travelType.toLowerCase(),
        collection: pkg.collection.toLowerCase(),
        priceBasis: pkg.priceBasis.toLowerCase().replace('_', '-'),
        accommodationCategory: pkg.accommodationCategory.toLowerCase(),
        showPrice: pkg.showPrice,
        startingPrice: pkg.showPrice && pkg.startingPrice ? Number(pkg.startingPrice) : null,
        destination: pkg.destination
          ? {
              ...pkg.destination,
              type: pkg.destination.type.toLowerCase(),
            }
          : null,
      })),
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
      package: {
        ...pkg,
        travelType: pkg.travelType.toLowerCase(),
        collection: pkg.collection.toLowerCase(),
        priceBasis: pkg.priceBasis.toLowerCase().replace('_', '-'),
        accommodationCategory: pkg.accommodationCategory.toLowerCase(),
        showPrice: pkg.showPrice,
        startingPrice: pkg.showPrice && pkg.startingPrice ? Number(pkg.startingPrice) : null,
        destination: pkg.destination
          ? {
              ...pkg.destination,
              type: pkg.destination.type.toLowerCase(),
            }
          : null,
      },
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
    res.json({ settings })
  } catch (err) {
    console.error('[Public] Site settings error:', err)
    res.status(500).json({ error: 'Failed to retrieve site settings.' })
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

    if (input.whatsapp && !/^[+\d][\d\s()-]{7,24}$/.test(input.whatsapp)) {
      res.status(400).json({
        error: 'Please correct the highlighted fields.',
        errors: { whatsapp: 'Enter a valid WhatsApp number.' },
      })
      return
    }

    if (input.type !== 'custom-trip' && !input.message) {
      res.status(400).json({
        error: 'Please correct the highlighted fields.',
        errors: { message: 'Please enter a message or enquiry details.' },
      })
      return
    }

    let safeTripDetails: Prisma.InputJsonValue | undefined
    if (input.tripDetails) {
      const serialized = JSON.stringify(input.tripDetails)
      if (serialized.length > 12000) {
        res.status(400).json({ error: 'Trip details exceed the allowed size.' })
        return
      }
      safeTripDetails = JSON.parse(serialized) as Prisma.InputJsonValue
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
        if (!existingCustomer.name?.trim()) updateData.name = input.name
        if (Object.keys(updateData).length > 0) {
          resolvedCustomer = await tx.customer.update({
            where: { id: existingCustomer.id },
            data: updateData,
          })
        }
      } else {
        resolvedCustomer = await tx.customer.create({
          data: {
            name: input.name,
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
          name: input.name,
          email: input.email,
          phone: input.phone,
          whatsapp: input.whatsapp ?? null,
          subject: input.subject ?? null,
          message: input.message ?? null,
          packageName: input.packageName ?? null,
          packageIdentifier: input.packageIdentifier ?? null,
          destination: input.destination ?? null,
          preferredDate: input.preferredDate ?? null,
          adults: input.adults ?? null,
          children: input.children ?? null,
          companyName: input.companyName ?? null,
          businessType: input.businessType ?? null,
          collaborationInterest: input.collaborationInterest ?? null,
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

    await recordActivityLog({
      action: 'ENQUIRY_SUBMITTED',
      entityType: 'Enquiry',
      entityId: enquiry.id,
      description: `New ${input.type} enquiry submitted by ${input.name} (${input.email}).`,
      metadata: {
        enquiryType: input.type,
        customerId: customer.id,
        isReturningCustomer,
        destination: input.destination ?? null,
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
