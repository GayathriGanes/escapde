import { Router, type IRouter } from 'express'
import type { EnquiryStatus, EnquiryType, Prisma } from '@prisma/client'
import { prisma } from '../lib/prisma.js'
import { requireSuperAdmin } from '../middleware/auth.js'

const router: IRouter = Router()
router.use(requireSuperAdmin)

const ENQUIRY_TYPE_LABELS: Record<EnquiryType, string> = {
  GENERAL: 'general',
  PACKAGE: 'package',
  CUSTOM_TRIP: 'custom-trip',
  PARTNERSHIP: 'partnership',
}

function extractCustomerPreferences(preferences: Prisma.JsonValue | null): string[] {
  if (!preferences) return []
  if (Array.isArray(preferences)) {
    return preferences.filter((entry): entry is string => typeof entry === 'string' && entry.trim().length > 0)
  }
  if (typeof preferences === 'object') {
    const obj = preferences as Record<string, unknown>
    const plan =
      obj.latestTripPlan && typeof obj.latestTripPlan === 'object'
        ? (obj.latestTripPlan as Record<string, unknown>)
        : obj

    const tags: string[] = []
    for (const key of ['travelType', 'destination', 'accommodation', 'experiences', 'pace']) {
      const value = plan[key]
      if (typeof value === 'string' && value.trim()) {
        tags.push(value.trim())
      } else if (Array.isArray(value)) {
        for (const item of value) {
          if (typeof item === 'string' && item.trim()) tags.push(item.trim())
        }
      }
    }
    for (const [key, value] of Object.entries(plan)) {
      if (key.startsWith('experience_') && (value === 'true' || value === true)) {
        const expName = key.slice('experience_'.length).trim()
        if (expName) tags.push(expName)
      }
    }
    return Array.from(new Set(tags)).slice(0, 6)
  }
  return []
}

function serializeCustomer(cust: {
  id: string
  name: string
  email: string | null
  phone: string | null
  whatsapp: string | null
  city: string | null
  country: string | null
  preferences: Prisma.JsonValue | null
  internalNotes: string | null
  createdAt: Date
  updatedAt: Date
  _count: {
    enquiries: number
    quotations: number
  }
}) {
  return {
    id: cust.id,
    name: cust.name,
    email: cust.email || '',
    phone: cust.phone || '',
    whatsapp: cust.whatsapp || null,
    city: cust.city || '',
    country: cust.country || 'India',
    preferences: extractCustomerPreferences(cust.preferences),
    internalNotes: cust.internalNotes || '',
    totalEnquiries: cust._count.enquiries,
    totalQuotations: cust._count.quotations,
    createdAt: cust.createdAt.toISOString(),
    updatedAt: cust.updatedAt.toISOString(),
  }
}

router.get('/', async (req, res) => {
  try {
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : ''
    const page = Math.max(1, Number(req.query.page) || 1)
    const limit = Math.min(Math.max(1, Number(req.query.limit) || 50), 100)
    const skip = (page - 1) * limit

    const where: Prisma.CustomerWhereInput = search
      ? {
          OR: [
            { name: { contains: search, mode: 'insensitive' } },
            { email: { contains: search, mode: 'insensitive' } },
            { phone: { contains: search, mode: 'insensitive' } },
            { city: { contains: search, mode: 'insensitive' } },
            { country: { contains: search, mode: 'insensitive' } },
          ],
        }
      : {}

    const [customers, total] = await Promise.all([
      prisma.customer.findMany({
        where,
        include: {
          _count: {
            select: {
              enquiries: true,
              quotations: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.customer.count({ where }),
    ])

    res.json({
      customers: customers.map(serializeCustomer),
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    })
  } catch (err) {
    console.error('[Customers] Failed to list customers:', err)
    res.status(500).json({ error: 'Failed to load customers.' })
  }
})

router.get('/:id', async (req, res) => {
  try {
    const customer = await prisma.customer.findUnique({
      where: { id: req.params.id },
      include: {
        _count: {
          select: {
            enquiries: true,
            quotations: true,
          },
        },
        enquiries: {
          select: {
            id: true,
            type: true,
            packageName: true,
            destination: true,
            preferredDate: true,
            status: true,
            createdAt: true,
          },
          orderBy: { createdAt: 'desc' },
          take: 10,
        },
      },
    })

    if (!customer) {
      res.status(404).json({ error: 'Customer not found.' })
      return
    }

    res.json({
      customer: {
        ...serializeCustomer(customer),
        recentEnquiries: customer.enquiries.map((e: {
          id: string
          type: EnquiryType
          packageName: string | null
          destination: string | null
          preferredDate: string | null
          status: EnquiryStatus
          createdAt: Date
        }) => ({
          id: e.id,
          type: ENQUIRY_TYPE_LABELS[e.type],
          packageName: e.packageName,
          destination: e.destination,
          preferredDate: e.preferredDate,
          status: e.status,
          createdAt: e.createdAt.toISOString(),
        })),
      },
    })
  } catch (err) {
    console.error('[Customers] Get error:', err)
    res.status(500).json({ error: 'Failed to load customer details.' })
  }
})

export default router
