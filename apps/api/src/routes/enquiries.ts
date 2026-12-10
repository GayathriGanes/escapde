import { Router, type IRouter } from 'express'
import { EnquiryStatus, EnquiryType, type Prisma } from '@prisma/client'
import { z } from 'zod'
import { recordActivityLog } from '../lib/activityLog.js'
import { prisma } from '../lib/prisma.js'
import { requireSuperAdmin } from '../middleware/auth.js'

const router: IRouter = Router()
router.use(requireSuperAdmin)

const ENQUIRY_TYPE_LABELS: Record<EnquiryType, 'general' | 'package' | 'custom-trip' | 'partnership'> = {
  GENERAL: 'general',
  PACKAGE: 'package',
  CUSTOM_TRIP: 'custom-trip',
  PARTNERSHIP: 'partnership',
}

const ENQUIRY_SOURCE_LABELS: Record<EnquiryType, string> = {
  GENERAL: 'Contact Form',
  PACKAGE: 'Package Enquiry',
  CUSTOM_TRIP: 'Plan Your Trip',
  PARTNERSHIP: 'Travel Partner',
}

const ENQUIRY_TYPE_BY_QUERY: Record<string, EnquiryType> = {
  general: EnquiryType.GENERAL,
  package: EnquiryType.PACKAGE,
  'custom-trip': EnquiryType.CUSTOM_TRIP,
  custom_trip: EnquiryType.CUSTOM_TRIP,
  partnership: EnquiryType.PARTNERSHIP,
}

const updateEnquirySchema = z.object({
  status: z.nativeEnum(EnquiryStatus, {
    message: 'Invalid enquiry status.',
  }),
})

function serializeEnquiry(enq: {
  id: string
  type: EnquiryType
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
  tripDetails: Prisma.JsonValue | null
  status: EnquiryStatus
  assignedToId: string | null
  customerId: string | null
  createdAt: Date
  updatedAt: Date
  assignedTo?: { id: string; name: string; email: string } | null
  customer?: { id: string; name: string; email: string | null; phone: string | null } | null
}) {
  return {
    id: enq.id,
    type: ENQUIRY_TYPE_LABELS[enq.type],
    sourceLabel: ENQUIRY_SOURCE_LABELS[enq.type],
    name: enq.name,
    email: enq.email,
    phone: enq.phone,
    whatsapp: enq.whatsapp,
    subject: enq.subject,
    message: enq.message,
    packageName: enq.packageName,
    packageIdentifier: enq.packageIdentifier,
    destination: enq.destination,
    preferredDate: enq.preferredDate,
    adults: enq.adults,
    children: enq.children,
    companyName: enq.companyName,
    businessType: enq.businessType,
    collaborationInterest: enq.collaborationInterest,
    tripDetails:
      enq.tripDetails && typeof enq.tripDetails === 'object' && !Array.isArray(enq.tripDetails)
        ? (enq.tripDetails as Record<string, unknown>)
        : null,
    status: enq.status,
    assignedTo: enq.assignedTo?.name || enq.assignedTo?.email || 'Unassigned',
    assignedToId: enq.assignedToId,
    customerId: enq.customerId,
    customer: enq.customer ?? null,
    createdAt: enq.createdAt.toISOString(),
    updatedAt: enq.updatedAt.toISOString(),
  }
}

router.get('/', async (req, res) => {
  try {
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : ''
    const statusParam = typeof req.query.status === 'string' ? req.query.status.trim().toUpperCase() : ''
    const typeParam = typeof req.query.type === 'string' ? req.query.type.trim().toLowerCase() : ''
    const page = Math.max(1, Number(req.query.page) || 1)
    const limit = Math.min(Math.max(1, Number(req.query.limit) || 50), 100)
    const skip = (page - 1) * limit

    const where: Prisma.EnquiryWhereInput = {}
    if (statusParam && statusParam !== 'ALL' && statusParam in EnquiryStatus) {
      where.status = EnquiryStatus[statusParam as keyof typeof EnquiryStatus]
    }
    if (typeParam && typeParam !== 'all' && typeParam in ENQUIRY_TYPE_BY_QUERY) {
      where.type = ENQUIRY_TYPE_BY_QUERY[typeParam]
    }
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
        { phone: { contains: search, mode: 'insensitive' } },
        { whatsapp: { contains: search, mode: 'insensitive' } },
        { packageName: { contains: search, mode: 'insensitive' } },
        { packageIdentifier: { contains: search, mode: 'insensitive' } },
        { destination: { contains: search, mode: 'insensitive' } },
        { subject: { contains: search, mode: 'insensitive' } },
        { companyName: { contains: search, mode: 'insensitive' } },
      ]
    }

    const [enquiries, total, groupedCounts] = await Promise.all([
      prisma.enquiry.findMany({
        where,
        include: {
          assignedTo: { select: { id: true, name: true, email: true } },
          customer: { select: { id: true, name: true, email: true, phone: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.enquiry.count({ where }),
      prisma.enquiry.groupBy({
        by: ['status'],
        _count: { status: true },
      }),
    ])

    const byStatus: Record<EnquiryStatus, number> = {
      NEW: 0,
      ASSIGNED: 0,
      CONTACTED: 0,
      QUALIFIED: 0,
      QUOTATION_SENT: 0,
      FOLLOW_UP: 0,
      CONVERTED: 0,
      LOST: 0,
    }
    let overallTotal = 0
    for (const row of groupedCounts) {
      byStatus[row.status] = row._count.status
      overallTotal += row._count.status
    }

    res.json({
      enquiries: enquiries.map(serializeEnquiry),
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
      stats: {
        total: overallTotal,
        byStatus,
      },
    })
  } catch (err) {
    console.error('[Enquiries] Failed to list enquiries:', err)
    res.status(500).json({ error: 'Failed to load enquiries.' })
  }
})

router.get('/:id', async (req, res) => {
  try {
    const enquiry = await prisma.enquiry.findUnique({
      where: { id: req.params.id },
      include: {
        assignedTo: { select: { id: true, name: true, email: true } },
        customer: { select: { id: true, name: true, email: true, phone: true } },
      },
    })
    if (!enquiry) {
      res.status(404).json({ error: 'Enquiry not found.' })
      return
    }
    res.json({ enquiry: serializeEnquiry(enquiry) })
  } catch (err) {
    console.error('[Enquiries] Get error:', err)
    res.status(500).json({ error: 'Failed to load enquiry details.' })
  }
})

router.patch('/:id', async (req, res) => {
  try {
    const parsed = updateEnquirySchema.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid status update.' })
      return
    }

    const existing = await prisma.enquiry.findUnique({ where: { id: req.params.id } })
    if (!existing) {
      res.status(404).json({ error: 'Enquiry not found.' })
      return
    }

    const updated = await prisma.enquiry.update({
      where: { id: req.params.id },
      data: { status: parsed.data.status },
      include: {
        assignedTo: { select: { id: true, name: true, email: true } },
        customer: { select: { id: true, name: true, email: true, phone: true } },
      },
    })

    await recordActivityLog({
      action: 'ENQUIRY_STATUS_UPDATED',
      entityType: 'Enquiry',
      entityId: updated.id,
      description: `Updated enquiry status for ${updated.name} from ${existing.status} to ${updated.status}.`,
      metadata: {
        previousStatus: existing.status,
        newStatus: updated.status,
      },
      ipAddress: req.ip ?? null,
      performedById: req.adminUser?.id ?? null,
    })

    res.json({ enquiry: serializeEnquiry(updated) })
  } catch (err) {
    console.error('[Enquiries] Status update error:', err)
    res.status(500).json({ error: 'Failed to update enquiry status.' })
  }
})

export default router
