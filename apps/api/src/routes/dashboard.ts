import { Router, type IRouter } from 'express'
import {
  EnquiryStatus,
  FollowUpStatus,
  PublishingStatus,
} from '@prisma/client'
import { prisma } from '../lib/prisma.js'
import { requireAuthenticatedAdmin, userHasPermission } from '../middleware/auth.js'

const router: IRouter = Router()
router.use(requireAuthenticatedAdmin)

const ACTIVE_ENQUIRY_STATUSES = new Set<EnquiryStatus>([
  EnquiryStatus.NEW,
  EnquiryStatus.ASSIGNED,
  EnquiryStatus.CONTACTED,
  EnquiryStatus.QUALIFIED,
  EnquiryStatus.QUOTATION_SENT,
  EnquiryStatus.FOLLOW_UP,
])

router.get('/summary', async (req, res) => {
  try {
    const actor = req.adminUser!
    const now = new Date()

    const canViewDashboard = userHasPermission(actor, 'dashboard', 'view')
    const canViewDestinations =
      userHasPermission(actor, 'destinations', 'view') || canViewDashboard
    const canViewPackages =
      userHasPermission(actor, 'packages', 'view') || canViewDashboard
    const canViewMedia =
      userHasPermission(actor, 'media', 'view') || canViewDashboard
    const canViewEnquiries = userHasPermission(actor, 'enquiries', 'view')
    const canManageEnquiries = userHasPermission(actor, 'enquiries', 'manage')
    const canViewCustomers = userHasPermission(actor, 'customers', 'view')
    const canManageCustomers = userHasPermission(actor, 'customers', 'manage')
    const canViewFollowUps = userHasPermission(actor, 'follow_ups', 'view')
    const canManageFollowUps = userHasPermission(actor, 'follow_ups', 'manage')
    const canViewActivityLogs = userHasPermission(actor, 'activity_logs', 'view')

    const enquiryScopeWhere = canManageEnquiries ? {} : { assignedToId: actor.id }
    const customerScopeWhere = canManageCustomers
      ? {}
      : {
          OR: [
            { enquiries: { some: { assignedToId: actor.id } } },
            { followUps: { some: { assignedToId: actor.id } } },
          ],
        }
    const followUpScopeWhere = canManageFollowUps
      ? {}
      : {
          OR: [{ assignedToId: actor.id }, { enquiry: { assignedToId: actor.id } }],
        }

    const [
      destinationGroups,
      destinationTypeGroups,
      homePageSelectedCount,
      packageGroups,
      mediaTotal,
      enquiryGroups,
      customerTotal,
      followUpRows,
      recentEnquiriesRaw,
      activePackagesRaw,
      recentLogsRaw,
    ] = await Promise.all([
      canViewDestinations
        ? prisma.destination.groupBy({
            by: ['status'],
            _count: { status: true },
          })
        : Promise.resolve([]),
      canViewDestinations
        ? prisma.destination.groupBy({
            by: ['type'],
            _count: { type: true },
          })
        : Promise.resolve([]),
      canViewDestinations
        ? prisma.destination.count({ where: { addToHomePage: true } })
        : Promise.resolve(0),
      canViewPackages
        ? prisma.package.groupBy({
            by: ['status'],
            _count: { status: true },
          })
        : Promise.resolve([]),
      canViewMedia ? prisma.media.count() : Promise.resolve(0),
      canViewEnquiries
        ? prisma.enquiry.groupBy({
            by: ['status'],
            where: enquiryScopeWhere,
            _count: { status: true },
          })
        : Promise.resolve([]),
      canViewCustomers ? prisma.customer.count({ where: customerScopeWhere }) : Promise.resolve(0),
      canViewFollowUps
        ? prisma.followUp.findMany({
            where: followUpScopeWhere,
            select: {
              id: true,
              title: true,
              dueDate: true,
              priority: true,
              status: true,
              notes: true,
              enquiry: {
                select: {
                  id: true,
                  name: true,
                  packageName: true,
                  destination: true,
                },
              },
              customer: {
                select: {
                  id: true,
                  name: true,
                  phone: true,
                },
              },
            },
            orderBy: [{ dueDate: 'asc' }],
          })
        : Promise.resolve([]),
      canViewEnquiries
        ? prisma.enquiry.findMany({
            where: enquiryScopeWhere,
            take: 5,
            orderBy: { createdAt: 'desc' },
            include: {
              assignedTo: { select: { id: true, name: true, email: true } },
              customer: { select: { id: true, name: true, email: true, phone: true } },
            },
          })
        : Promise.resolve([]),
      canViewPackages
        ? prisma.package.findMany({
            where: { status: PublishingStatus.PUBLISHED },
            take: 4,
            orderBy: [{ featured: 'desc' }, { updatedAt: 'desc' }],
            select: {
              id: true,
              title: true,
              slug: true,
              identifier: true,
              travelType: true,
              summary: true,
              startingPrice: true,
              showPrice: true,
              days: true,
              nights: true,
              featured: true,
            },
          })
        : Promise.resolve([]),
      canViewActivityLogs
        ? prisma.activityLog.findMany({
            take: 6,
            orderBy: { createdAt: 'desc' },
            include: {
              performedBy: { select: { id: true, name: true, email: true } },
            },
          })
        : Promise.resolve([]),
    ])

    const destByStatus: Record<PublishingStatus, number> = {
      PUBLISHED: 0,
      DRAFT: 0,
      ARCHIVED: 0,
    }
    let destTotal = 0
    for (const row of destinationGroups) {
      destByStatus[row.status] = row._count.status
      destTotal += row._count.status
    }
    let domesticCount = 0
    let internationalCount = 0
    for (const row of destinationTypeGroups) {
      if (row.type === 'DOMESTIC') {
        domesticCount += row._count.type
      } else {
        internationalCount += row._count.type
      }
    }

    const pkgByStatus: Record<PublishingStatus, number> = {
      PUBLISHED: 0,
      DRAFT: 0,
      ARCHIVED: 0,
    }
    let pkgTotal = 0
    for (const row of packageGroups) {
      pkgByStatus[row.status] = row._count.status
      pkgTotal += row._count.status
    }

    const enquiryByStatus: Record<EnquiryStatus, number> = {
      NEW: 0,
      ASSIGNED: 0,
      CONTACTED: 0,
      QUALIFIED: 0,
      QUOTATION_SENT: 0,
      FOLLOW_UP: 0,
      CONVERTED: 0,
      LOST: 0,
    }
    let enquiryTotal = 0
    let activeEnquiriesCount = 0
    for (const row of enquiryGroups) {
      enquiryByStatus[row.status] = row._count.status
      enquiryTotal += row._count.status
      if (ACTIVE_ENQUIRY_STATUSES.has(row.status)) {
        activeEnquiriesCount += row._count.status
      }
    }

    let followUpPending = 0
    let followUpOverdue = 0
    let followUpCompleted = 0
    const upcomingFollowUps: Array<{
      id: string
      title: string
      dueDate: string
      priority: string
      status: FollowUpStatus
      effectiveStatus: FollowUpStatus
      isOverdue: boolean
      notes: string | null
      customerName: string | null
      enquiryLabel: string | null
    }> = []

    for (const fu of followUpRows) {
      const isCompleted = fu.status === FollowUpStatus.COMPLETED
      if (isCompleted) {
        followUpCompleted++
        continue
      }

      const isOverdue = fu.status === FollowUpStatus.OVERDUE || fu.dueDate.getTime() < now.getTime()
      followUpPending++
      if (isOverdue) {
        followUpOverdue++
      }

      if (upcomingFollowUps.length < 5) {
        upcomingFollowUps.push({
          id: fu.id,
          title: fu.title,
          dueDate: fu.dueDate.toISOString(),
          priority: fu.priority,
          status: fu.status,
          effectiveStatus: isOverdue ? FollowUpStatus.OVERDUE : FollowUpStatus.PENDING,
          isOverdue,
          notes: fu.notes,
          customerName: fu.customer?.name || fu.enquiry?.name || null,
          enquiryLabel: fu.enquiry?.packageName || fu.enquiry?.destination || null,
        })
      }
    }

    res.json({
      generatedAt: now.toISOString(),
      destinations: {
        total: destTotal,
        published: destByStatus.PUBLISHED,
        draft: destByStatus.DRAFT,
        archived: destByStatus.ARCHIVED,
        homePageSelected: homePageSelectedCount,
        domestic: domesticCount,
        international: internationalCount,
      },
      packages: {
        total: pkgTotal,
        published: pkgByStatus.PUBLISHED,
        draft: pkgByStatus.DRAFT,
        archived: pkgByStatus.ARCHIVED,
      },
      media: {
        total: mediaTotal,
      },
      enquiries: {
        total: enquiryTotal,
        newCount: enquiryByStatus.NEW,
        activeCount: activeEnquiriesCount,
        byStatus: enquiryByStatus,
      },
      customers: {
        total: customerTotal,
      },
      followUps: {
        total: followUpRows.length,
        pending: followUpPending,
        overdue: followUpOverdue,
        completed: followUpCompleted,
      },
      recentEnquiries: recentEnquiriesRaw.map((enq) => ({
        id: enq.id,
        type: enq.type.toLowerCase().replace('_', '-'),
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
        tripDetails: enq.tripDetails,
        status: enq.status,
        assignedTo: enq.assignedTo?.name || enq.assignedTo?.email || 'Unassigned',
        assignedToId: enq.assignedToId,
        customerId: enq.customerId,
        customer: enq.customer,
        createdAt: enq.createdAt.toISOString(),
        updatedAt: enq.updatedAt.toISOString(),
      })),
      upcomingFollowUps,
      activePackages: activePackagesRaw.map((pkg) => ({
        id: pkg.id,
        title: pkg.title,
        slug: pkg.slug,
        identifier: pkg.identifier,
        travelType: pkg.travelType.toLowerCase(),
        summary: pkg.summary,
        startingPrice: Number(pkg.startingPrice),
        showPrice: pkg.showPrice,
        days: pkg.days,
        nights: pkg.nights,
        featured: pkg.featured,
      })),
      recentActivity: recentLogsRaw.map((log) => ({
        id: log.id,
        action: log.action,
        entityType: log.entityType,
        entityId: log.entityId,
        description: log.description,
        ipAddress: log.ipAddress || '127.0.0.1',
        performedBy: log.performedBy?.name || log.performedBy?.email || 'System CLI',
        performedByEmail: log.performedBy?.email || null,
        createdAt: log.createdAt.toISOString(),
        isRealDbRecord: true,
      })),
    })
  } catch (err) {
    console.error('[Dashboard] Summary error:', err)
    res.status(500).json({ error: 'Failed to load dashboard statistics.' })
  }
})

export default router
