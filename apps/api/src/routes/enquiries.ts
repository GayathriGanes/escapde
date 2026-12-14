import { Router, type IRouter } from 'express'
import { EnquiryStatus, EnquiryType, type Prisma } from '@prisma/client'
import { z } from 'zod'
import { recordActivityLog } from '../lib/activityLog.js'
import { prisma } from '../lib/prisma.js'
import { requirePermission, userHasPermission } from '../middleware/auth.js'

const router: IRouter = Router()

function escapeCsvCell(value: unknown): string {
  const str = value === null || value === undefined ? '' : String(value)
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`
  }
  return str
}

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

const updateEnquirySchema = z
  .object({
    status: z
      .nativeEnum(EnquiryStatus, {
        message: 'Invalid enquiry status.',
      })
      .optional(),
    assignedToId: z.string().uuid('Invalid assignee ID.').nullable().optional(),
  })
  .refine((data) => data.status !== undefined || data.assignedToId !== undefined, {
    message: 'Provide status or assignedToId to update.',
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

router.get('/', requirePermission('enquiries', 'view'), async (req, res) => {
  try {
    const actor = req.adminUser!
    const canManageAll = userHasPermission(actor, 'enquiries', 'manage')
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : ''
    const statusParam = typeof req.query.status === 'string' ? req.query.status.trim().toUpperCase() : ''
    const typeParam = typeof req.query.type === 'string' ? req.query.type.trim().toLowerCase() : ''
    const page = Math.max(1, Number(req.query.page) || 1)
    const limit = Math.min(Math.max(1, Number(req.query.limit) || 50), 100)
    const skip = (page - 1) * limit

    const scopeWhere: Prisma.EnquiryWhereInput = canManageAll ? {} : { assignedToId: actor.id }
    const where: Prisma.EnquiryWhereInput = { ...scopeWhere }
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
        where: scopeWhere,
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

router.get('/export', requirePermission('enquiries', 'export'), async (req, res) => {
  try {
    const actor = req.adminUser!
    const canManageAll = userHasPermission(actor, 'enquiries', 'manage')
    const rows = await prisma.enquiry.findMany({
      where: canManageAll ? undefined : { assignedToId: actor.id },
      include: {
        assignedTo: { select: { name: true, email: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 1000,
    })

    const header = [
      'Enquiry ID',
      'Created At',
      'Status',
      'Type',
      'Name',
      'Email',
      'Phone',
      'Package / Destination',
      'Preferred Date',
      'Assigned To',
    ]
    const csvRows = rows.map((e) => [
      e.id,
      e.createdAt.toISOString(),
      e.status,
      ENQUIRY_SOURCE_LABELS[e.type],
      e.name,
      e.email,
      e.phone,
      e.packageName || e.destination || '',
      e.preferredDate || '',
      e.assignedTo?.name || e.assignedTo?.email || 'Unassigned',
    ])
    const csv = [header, ...csvRows].map((r) => r.map(escapeCsvCell).join(',')).join('\n')
    res.setHeader('Content-Type', 'text/csv; charset=utf-8')
    res.setHeader('Content-Disposition', 'attachment; filename="escapde-enquiries.csv"')
    res.send(csv)
  } catch (err) {
    console.error('[Enquiries] Export error:', err)
    res.status(500).json({ error: 'Failed to export enquiries.' })
  }
})

router.get('/:id', requirePermission('enquiries', 'view'), async (req, res) => {
  try {
    const actor = req.adminUser!
    const canManageAll = userHasPermission(actor, 'enquiries', 'manage')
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
    if (!canManageAll && enquiry.assignedToId !== actor.id) {
      res.status(403).json({
        error: 'You can only view enquiries assigned to you.',
        requiredPermission: 'enquiries:manage',
      })
      return
    }
    res.json({ enquiry: serializeEnquiry(enquiry) })
  } catch (err) {
    console.error('[Enquiries] Get error:', err)
    res.status(500).json({ error: 'Failed to load enquiry details.' })
  }
})

router.patch('/:id', requirePermission('enquiries', 'edit'), async (req, res) => {
  try {
    const actor = req.adminUser!
    const canManageAll = userHasPermission(actor, 'enquiries', 'manage')
    const parsed = updateEnquirySchema.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid update payload.' })
      return
    }

    const existing = await prisma.enquiry.findUnique({ where: { id: req.params.id } })
    if (!existing) {
      res.status(404).json({ error: 'Enquiry not found.' })
      return
    }

    if (!canManageAll && existing.assignedToId !== actor.id) {
      res.status(403).json({
        error: 'You can only edit enquiries assigned to your account.',
        requiredPermission: 'enquiries:manage',
      })
      return
    }

    if (parsed.data.assignedToId !== undefined && !canManageAll) {
      res.status(403).json({
        error: 'Manage permission is required to assign or reassign enquiries.',
        requiredPermission: 'enquiries:manage',
      })
      return
    }

    if (parsed.data.assignedToId) {
      const targetUser = await prisma.user.findUnique({
        where: { id: parsed.data.assignedToId },
        select: { id: true, isActive: true },
      })
      if (!targetUser || !targetUser.isActive) {
        res.status(400).json({ error: 'Selected assignee is not an active team member.' })
        return
      }
    }

    const updateData: Prisma.EnquiryUncheckedUpdateInput = {}
    if (parsed.data.status !== undefined) updateData.status = parsed.data.status
    if (parsed.data.assignedToId !== undefined) updateData.assignedToId = parsed.data.assignedToId

    const updated = await prisma.enquiry.update({
      where: { id: req.params.id },
      data: updateData,
      include: {
        assignedTo: { select: { id: true, name: true, email: true } },
        customer: { select: { id: true, name: true, email: true, phone: true } },
      },
    })

    await recordActivityLog({
      action:
        parsed.data.assignedToId !== undefined && parsed.data.status === undefined
          ? 'ENQUIRY_ASSIGNED'
          : 'ENQUIRY_STATUS_UPDATED',
      entityType: 'Enquiry',
      entityId: updated.id,
      description: `Updated enquiry for ${updated.name} (status: ${updated.status}, assigned: ${updated.assignedTo?.name || updated.assignedTo?.email || 'Unassigned'}).`,
      metadata: {
        previousStatus: existing.status,
        newStatus: updated.status,
        previousAssignedToId: existing.assignedToId,
        newAssignedToId: updated.assignedToId,
      },
      ipAddress: req.ip ?? null,
      performedById: actor.id,
    })

    res.json({ enquiry: serializeEnquiry(updated) })
  } catch (err) {
    console.error('[Enquiries] Status update error:', err)
    res.status(500).json({ error: 'Failed to update enquiry.' })
  }
})

router.delete('/:id', requirePermission('enquiries', 'delete'), async (req, res) => {
  try {
    const actor = req.adminUser!
    const canManageAll = userHasPermission(actor, 'enquiries', 'manage')
    const existing = await prisma.enquiry.findUnique({ where: { id: req.params.id } })
    if (!existing) {
      res.status(404).json({ error: 'Enquiry not found.' })
      return
    }
    if (!canManageAll && existing.assignedToId !== actor.id) {
      res.status(403).json({ error: 'You can only delete enquiries assigned to your account.' })
      return
    }
    await prisma.enquiry.delete({ where: { id: existing.id } })
    await recordActivityLog({
      action: 'ENQUIRY_DELETED',
      entityType: 'Enquiry',
      entityId: existing.id,
      description: `Deleted enquiry from ${existing.name} (${existing.email}).`,
      ipAddress: req.ip ?? null,
      performedById: actor.id,
    })
    res.json({ deleted: true, id: existing.id })
  } catch (err) {
    console.error('[Enquiries] Delete error:', err)
    res.status(500).json({ error: 'Failed to delete enquiry.' })
  }
})

export default router
